import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Post, PostDocument } from './schemas/post.schema';
import {
  LikeEvent,
  LikeEventDocument,
} from '../publicaciones/schemas/like-event.schema';

import { CreatePostDto } from './dto/create-post.dto';
import { ListPostsDto } from './dto/list-posts.dto';
import type { OrdenPublicaciones } from './dto/list-posts.dto';
import { CompartirPublicacionDto } from './dto/compartir-publicacion.dto';

import type { TokenPayload } from '../auth/token-payload.interface';

const CAMPOS_USUARIO = 'nombre apellido nombreUsuario imagenPerfil';

// Orden de cada opción del listado. Los *Count se calculan en la agregación.
const ORDEN_SORT: Record<OrdenPublicaciones, Record<string, 1 | -1>> = {
  fecha: { createdAt: -1, _id: -1 },
  likes: { likesCount: -1, createdAt: -1, _id: -1 },
  guardados: { guardadosCount: -1, createdAt: -1, _id: -1 },
  compartidos: { compartidosCount: -1, createdAt: -1, _id: -1 },
};

@Injectable()
export class PostsService {
  constructor(
    @InjectModel(Post.name)
    private postModel: Model<PostDocument>,

    @InjectModel(LikeEvent.name)
    private likeEventModel: Model<LikeEventDocument>,
  ) {}

  // CREAR PUBLICACIÓN

  async crear(
    dto: CreatePostDto,
    autorId: string,
    file?: Express.Multer.File,
  ) {
    const post = await this.postModel.create({
      titulo: dto.titulo,
      descripcion: dto.descripcion,
      imagen: file ? `/uploads/${file.filename}` : '',
      autor: new Types.ObjectId(autorId),
    });

    await post.populate('autor', CAMPOS_USUARIO);

    return {
      ...post.toObject(),
      likesCount: 0,
      meGusta: false,
      guardadosCount: 0,
      guardado: false,
      compartidosCount: 0,
    };
  }

  // LISTAR PUBLICACIONES

  async listar(q: ListPostsDto, usuarioId: string) {
    const filtro: Record<string, any> = { activo: true };

    if (q.usuario) {
      filtro.autor = new Types.ObjectId(q.usuario);
    }

    return this.listarConFiltro(filtro, q, usuarioId);
  }

  // LISTAR GUARDADOS DEL USUARIO

  async listarGuardados(q: ListPostsDto, usuarioId: string) {
    const filtro: Record<string, any> = {
      activo: true,
      guardadoPor: new Types.ObjectId(usuarioId),
    };

    return this.listarConFiltro(filtro, q, usuarioId);
  }

  // LISTAR PUBLICACIONES COMPARTIDAS CONMIGO
  // Devuelve cada publicación una sola vez, con la lista de usuarios que la compartieron.

  async listarCompartidas(q: ListPostsDto, usuarioId: string) {
    const uid = new Types.ObjectId(usuarioId);
    const filtro: Record<string, any> = {
      activo: true,
      'compartidos.a': uid,
    };

    const [total, docs] = await Promise.all([
      this.postModel.countDocuments(filtro),
      this.postModel
        .find(filtro)
        .select('titulo descripcion imagen createdAt autor likes guardadoPor compartidos')
        .sort({ _id: -1 })
        .skip(q.offset)
        .limit(q.limit)
        .populate('autor', CAMPOS_USUARIO)
        .populate('compartidos.de', CAMPOS_USUARIO)
        .lean(),
    ]);

    const items = docs.map((p: any) => {
      const likes: Types.ObjectId[] = p.likes ?? [];
      const guardados: Types.ObjectId[] = p.guardadoPor ?? [];
      const compartidos: any[] = p.compartidos ?? [];

      return {
        _id: p._id,
        titulo: p.titulo,
        descripcion: p.descripcion,
        imagen: p.imagen,
        createdAt: p.createdAt,
        autor: p.autor,
        likesCount: likes.length,
        meGusta: likes.some((id) => id.equals(uid)),
        guardadosCount: guardados.length,
        guardado: guardados.some((id) => id.equals(uid)),
        compartidosCount: compartidos.length,
        compartidoPor: compartidos
          .filter((c) => c.a.equals(uid))
          .map((c) => ({ usuario: c.de, fecha: c.createdAt })),
      };
    });

    return {
      total,
      offset: q.offset,
      limit: q.limit,
      items,
    };
  }

  // LISTAR PUBLICACIONES DE UN USUARIO

  async listarPorUsuario(usuarioId: string) {
    if (!Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException(
        'El id del usuario no es válido',
      );
    }

    const publicaciones = await this.postModel
      .find({
        autor: new Types.ObjectId(usuarioId),
        activo: true,
      })
      .select('titulo descripcion imagen createdAt autor')
      .populate('autor', CAMPOS_USUARIO)
      .sort({ createdAt: -1 })
      .lean();

    return publicaciones;
  }

  // GUARDAR PUBLICACIÓN

  async guardar(id: string, usuarioId: string) {
    this.validarId(id);

    const uid = new Types.ObjectId(usuarioId);

    const res = await this.postModel.updateOne(
      {
        _id: id,
        activo: true,
        guardadoPor: { $ne: uid },
      },
      {
        $addToSet: { guardadoPor: uid },
      },
    );

    if (res.matchedCount === 0) {
      await this.asegurarExiste(id);

      throw new ConflictException(
        'La publicación ya está en tus guardados',
      );
    }

    return {
      guardado: true,
      guardadosCount: await this.contarCampo(id, 'guardadoPor'),
    };
  }

  // QUITAR PUBLICACIÓN DE GUARDADOS

  async quitarGuardado(id: string, usuarioId: string) {
    this.validarId(id);

    const uid = new Types.ObjectId(usuarioId);

    const res = await this.postModel.updateOne(
      {
        _id: id,
        activo: true,
        guardadoPor: uid,
      },
      {
        $pull: { guardadoPor: uid },
      },
    );

    if (res.matchedCount === 0) {
      await this.asegurarExiste(id);

      throw new NotFoundException(
        'La publicación no está en tus guardados',
      );
    }

    return {
      guardado: false,
      guardadosCount: await this.contarCampo(id, 'guardadoPor'),
    };
  }

  // COMPARTIR PUBLICACIÓN CON OTRO USUARIO

   async compartir(
    id: string,
    usuarioId: string,
    dto: CompartirPublicacionDto,
  ) {
    this.validarId(id);
    this.validarId(dto.destinatarioId);

    if (dto.destinatarioId === usuarioId) {
      throw new BadRequestException(
        'No podés compartir una publicación con vos mismo',
      );
    }

    await this.asegurarExiste(id);

    // Se consulta la colección directamente para no inyectar el modelo de usuarios.
    const destino = await this.postModel.db
      .collection('users')
      .findOne(
        { _id: new Types.ObjectId(dto.destinatarioId), activo: true },
        { projection: { _id: 1 } },
      );

    if (!destino) {
      throw new NotFoundException(
        'El usuario destinatario no existe o está deshabilitado',
      );
    }

    await this.postModel.updateOne(
      { _id: id, activo: true },
      {
        $push: {
          compartidos: {
            de: new Types.ObjectId(usuarioId),
            a: destino._id,
            createdAt: new Date(),
          },
        },
      },
    );

    return {
      message: 'Publicación compartida',
      compartidosCount: await this.contarCampo(id, 'compartidos'),
    };
  }

  // DAR ME GUSTA

  async darLike(id: string, usuarioId: string) {
    this.validarId(id);

    const uid = new Types.ObjectId(usuarioId);

    // Comprobar que la publicación exista y esté activa.
    const post = await this.postModel
      .findOne({
        _id: id,
        activo: true,
      })
      .select('autor')
      .lean();

    if (!post) {
      throw new NotFoundException(
        'La publicación no existe',
      );
    }

    // Agregar el usuario al array de likes.
    const res = await this.postModel.updateOne(
      {
        _id: id,
        activo: true,
        likes: { $ne: uid },
      },
      {
        $addToSet: { likes: uid },
      },
    );

    if (res.matchedCount === 0) {
      throw new ConflictException(
        'Ya le diste me gusta a esta publicación',
      );
    }

    // Registrar el evento histórico del Me gusta.
    await this.likeEventModel.create({
      publicacion: new Types.ObjectId(id),
      usuario: uid,
      autorPublicacion: post.autor,
    });

    return {
      meGusta: true,
      likesCount: await this.contarLikes(id),
    };
  }

  // QUITAR ME GUSTA

  async quitarLike(id: string, usuarioId: string) {
    this.validarId(id);

    const uid = new Types.ObjectId(usuarioId);

    const res = await this.postModel.updateOne(
      {
        _id: id,
        activo: true,
        likes: uid,
      },
      {
        $pull: { likes: uid },
      },
    );

    if (res.matchedCount === 0) {
      await this.asegurarExiste(id);

      throw new NotFoundException(
        'No tenías un me gusta en esta publicación',
      );
    }

    // Conservamos el evento histórico.
    return {
      meGusta: false,
      likesCount: await this.contarLikes(id),
    };
  }

  // OBTENER ME GUSTA AGRUPADOS POR DÍA

  async obtenerMeGustaPorDia() {
    return this.likeEventModel.aggregate([
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
              timezone: 'America/Argentina/Buenos_Aires',
            },
          },
          cantidad: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          fecha: '$_id',
          cantidad: 1,
        },
      },
      {
        $sort: {
          fecha: 1,
        },
      },
    ]);
  }

  // ELIMINAR PUBLICACIÓN

  async eliminar(id: string, usuario: TokenPayload) {
    this.validarId(id);

    const post = await this.postModel.findOne({
      _id: id,
      activo: true,
    });

    if (!post) {
      throw new NotFoundException(
        'La publicación no existe',
      );
    }

    const esAdmin = usuario.perfil === 'administrador';

    if (
      !esAdmin &&
      post.autor.toString() !== usuario.sub
    ) {
      throw new ForbiddenException(
        'Solo el autor o un administrador puede eliminar esta publicación',
      );
    }

    post.activo = false;

    await post.save();

    return {
      message: 'Publicación eliminada',
    };
  }

  // LISTADO COMÚN (listar y listarGuardados)

  private async listarConFiltro(
    filtro: Record<string, any>,
    q: ListPostsDto,
    usuarioId: string,
  ) {
    const uid = new Types.ObjectId(usuarioId);

    const pipeline: any[] = [
      { $match: filtro },
      {
        $addFields: {
          likesCount: { $size: { $ifNull: ['$likes', []] } },
          meGusta: { $in: [uid, { $ifNull: ['$likes', []] }] },
          guardadosCount: { $size: { $ifNull: ['$guardadoPor', []] } },
          guardado: { $in: [uid, { $ifNull: ['$guardadoPor', []] }] },
          compartidosCount: { $size: { $ifNull: ['$compartidos', []] } },
        },
      },
      { $sort: ORDEN_SORT[q.orden ?? 'fecha'] },
      { $skip: q.offset },
      { $limit: q.limit },
      {
        $lookup: {
          from: 'users',
          localField: 'autor',
          foreignField: '_id',
          as: 'autor',
        },
      },
      { $unwind: '$autor' },
      {
        $project: {
          titulo: 1,
          descripcion: 1,
          imagen: 1,
          createdAt: 1,
          likesCount: 1,
          meGusta: 1,
          guardadosCount: 1,
          guardado: 1,
          compartidosCount: 1,
          'autor._id': 1,
          'autor.nombre': 1,
          'autor.apellido': 1,
          'autor.nombreUsuario': 1,
          'autor.imagenPerfil': 1,
        },
      },
    ];

    const [items, total] = await Promise.all([
      this.postModel.aggregate(pipeline),
      this.postModel.countDocuments(filtro),
    ]);

    return {
      total,
      offset: q.offset,
      limit: q.limit,
      items,
    };
  }

  // VALIDAR IDENTIFICADOR

  private validarId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(
        'El id de la publicación no es válido',
      );
    }
  }

  // COMPROBAR QUE EXISTA LA PUBLICACIÓN

  private async asegurarExiste(id: string): Promise<void> {
    const existe = await this.postModel.exists({
      _id: id,
      activo: true,
    });

    if (!existe) {
      throw new NotFoundException(
        'La publicación no existe',
      );
    }
  }

  // CONTAR ME GUSTA ACTUALES

  private async contarLikes(id: string): Promise<number> {
    return this.contarCampo(id, 'likes');
  }

  // CONTAR ELEMENTOS DE UN ARRAY DE LA PUBLICACIÓN

  private async contarCampo(
    id: string,
    campo: 'likes' | 'guardadoPor' | 'compartidos',
  ): Promise<number> {
    const post = await this.postModel.findById(id, campo).lean();
    return post ? ((post[campo] as unknown[] | undefined) ?? []).length : 0;
  }
}
