import {
  ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Comentario, ComentarioDocument } from './schemas/comentario.schema';
import { Post, PostDocument } from './schemas/post.schema';
import { CrearComentarioDto } from './dto/crear-comentario.dto';
import { EditarComentarioDto } from './dto/editar-comentario.dto';
import { TokenPayload } from '../auth/token-payload.interface';

const POPULAR_AUTOR = 'nombre apellido nombreUsuario imagenPerfil';

@Injectable()
export class ComentariosService {
  constructor(
    @InjectModel(Comentario.name) private comentarioModel: Model<ComentarioDocument>,
    @InjectModel(Post.name) private postModel: Model<PostDocument>,
  ) {}

  async crear(publicacionId: string, usuarioId: string, dto: CrearComentarioDto) {
    await this.verificarPublicacion(publicacionId);

    const comentario = await this.comentarioModel.create({
      publicacion: publicacionId,
      autor: usuarioId,
      texto: dto.texto.trim(),
    });

    return comentario.populate('autor', POPULAR_AUTOR);
  }

  async listar(publicacionId: string, offset = 0, limit = 5) {
    await this.verificarPublicacion(publicacionId);

    const filtro = { publicacion: publicacionId, activo: true };

    const [total, items] = await Promise.all([
      this.comentarioModel.countDocuments(filtro),
      this.comentarioModel
        .find(filtro)
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .populate('autor', POPULAR_AUTOR)
        .lean(),
    ]);

    return { total, offset, limit, items };
  }

  // EDITAR COMENTARIO (solo el autor)
  async editar(id: string, usuario: TokenPayload, dto: EditarComentarioDto) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Comentario no encontrado');

    const comentario = await this.comentarioModel.findOne({ _id: id, activo: true });
    if (!comentario) throw new NotFoundException('Comentario no encontrado');

    if (comentario.autor.toString() !== usuario.sub) {
      throw new ForbiddenException('Solo el autor puede editar el comentario');
    }

    comentario.texto = dto.texto.trim();
    comentario.editado = true;
    await comentario.save();

    return comentario.populate('autor', POPULAR_AUTOR);
  }

  async eliminar(id: string, usuario: TokenPayload) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Comentario no encontrado');

    const comentario = await this.comentarioModel.findOne({ _id: id, activo: true });
    if (!comentario) throw new NotFoundException('Comentario no encontrado');

    const esAutor = comentario.autor.toString() === usuario.sub;
    const esAdmin = usuario.perfil === 'administrador';
    if (!esAutor && !esAdmin) {
      throw new ForbiddenException('Solo el autor o un administrador puede eliminar el comentario');
    }

    comentario.activo = false;
    await comentario.save();
    return { message: 'Comentario eliminado' };
  }

  private async verificarPublicacion(publicacionId: string) {
    if (!Types.ObjectId.isValid(publicacionId)) {
      throw new NotFoundException('Publicación no encontrada');
    }
    const existe = await this.postModel.exists({ _id: publicacionId, activo: true });
    if (!existe) throw new NotFoundException('Publicación no encontrada');
  }
}
