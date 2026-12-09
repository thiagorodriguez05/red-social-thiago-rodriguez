import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import * as bcrypt from 'bcrypt';
import { unlink } from 'fs/promises';

import { User, UserDocument } from './schemas/user.schema';
import { Visita, VisitaDocument } from './schemas/visita.schema';
import { CrearUsuarioDto } from './dto/crear-usuario.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,

    @InjectModel(Visita.name)
    private visitaModel: Model<VisitaDocument>,
  ) {}

  // LISTAR USUARIOS
  listar() {
    return this.userModel
      .find()
      .select('-password -__v')
      .sort({ _id: -1 })
      .lean();
  }

  // LISTA MÍNIMA PARA COMPARTIR (usuarios activos, sin el usuario actual)
  listarParaCompartir(usuarioId: string) {
    return this.userModel
      .find({
        activo: true,
        _id: { $ne: new Types.ObjectId(usuarioId) },
      })
      .select('_id nombre apellido nombreUsuario imagenPerfil')
      .sort({ nombreUsuario: 1 })
      .lean();
  }

  // CREAR USUARIO
  async crear(dto: CrearUsuarioDto, file?: Express.Multer.File) {
    const existe = await this.userModel.exists({
      $or: [
        { correo: dto.correo.toLowerCase() },
        { nombreUsuario: dto.nombreUsuario },
      ],
    });

    if (existe) {
      await this.borrarArchivo(file);

      throw new ConflictException(
        'El correo o el nombre de usuario ya están registrados',
      );
    }

    const hash = await bcrypt.hash(dto.password, 10);

    try {
      const user = await this.userModel.create({
        ...dto,
        password: hash,
        imagenPerfil: file ? `/uploads/${file.filename}` : '',
      });

      const { password, __v, ...publico } = user.toObject();

      return publico;
    } catch (error) {
      await this.borrarArchivo(file);
      throw error;
    }
  }

  // CAMBIAR ESTADO DEL USUARIO
  async cambiarEstado(id: string, activo: boolean) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const usuario = await this.userModel
      .findByIdAndUpdate(id, { activo }, { new: true })
      .select('-password -__v')
      .lean();

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return usuario;
  }

  // OBTENER PERFIL PÚBLICO
  async obtenerPerfilPublico(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('El id del usuario no es válido');
    }

    const usuario = await this.userModel
      .findOne({
        _id: id,
        activo: true,
      })
      .select('_id nombre apellido nombreUsuario descripcion imagenPerfil')
      .lean();

    if (!usuario) {
      throw new NotFoundException(
        'El usuario no existe o no está disponible',
      );
    }

    return usuario;
  }

  // REGISTRAR VISITA A UN PERFIL
  async registrarVisitaPerfil(
    perfilId: string,
    visitanteId: string,
  ) {
    if (
      !Types.ObjectId.isValid(perfilId) ||
      !Types.ObjectId.isValid(visitanteId)
    ) {
      throw new BadRequestException('El identificador no es válido');
    }

    // No registrar visitas al propio perfil.
    if (perfilId === visitanteId) {
      return { registrada: false };
    }

    // Verificar que el perfil visitado exista y esté habilitado.
    const perfilExiste = await this.userModel.exists({
      _id: perfilId,
      activo: true,
    });

    if (!perfilExiste) {
      throw new NotFoundException(
        'El usuario no existe o no está disponible',
      );
    }

    // Guardar la visita.
    await this.visitaModel.create({
      visitante: new Types.ObjectId(visitanteId),
      perfilVisitado: new Types.ObjectId(perfilId),
    });

    return { registrada: true };
  }

  // OBTENER CANTIDAD DE VISITAS POR USUARIO
  async obtenerEstadisticasVisitas() {
    return this.visitaModel.aggregate([
      {
        $group: {
          _id: '$perfilVisitado',
          cantidadVisitas: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          usuarioId: { $toString: '$_id' },
          cantidadVisitas: 1,
        },
      },
    ]);
  }

  // ELIMINAR ARCHIVO SUBIDO SI OCURRE UN ERROR
  private async borrarArchivo(file?: Express.Multer.File) {
    if (!file) return;

    await unlink(file.path).catch(() => undefined);
  }
}
