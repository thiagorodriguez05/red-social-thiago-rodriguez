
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

import type { TokenPayload } from '../auth/token-payload.interface';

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

    await post.populate(
      'autor',
      'nombre apellido nombreUsuario imagenPerfil',
    );

    return {
      ...post.toObject(),
      likesCount: 0,
      meGusta: false,
    };
  }

  // LISTAR PUBLICACIONES

  async listar(q: ListPostsDto, usuarioId: string) {
    const filtro: Record<string, any> = {
      activo: true,
    };

    if (q.usuario) {
      filtro.autor = new Types.ObjectId(q.usuario);
    }

    const orden: Record<string, 1 | -1> =
      q.orden === 'likes'
        ? { likesCount: -1, createdAt: -1, _id: -1 }
        : { createdAt: -1, _id: -1 };

    const uid = new Types.ObjectId(usuarioId);

    const pipeline: any[] = [
      { $match: filtro },
      {
        $addFields: {
          likesCount: { $size: '$likes' },
          meGusta: { $in: [uid, '$likes'] },
        },
      },
      { $sort: orden },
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
      .populate(
        'autor',
        'nombre apellido nombreUsuario imagenPerfil',
      )
      .sort({ createdAt: -1 })
      .lean();

    return publicaciones;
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
    const post = await this.postModel
      .findById(id, 'likes')
      .lean();

    return post?.likes.length ?? 0;
  }
}
