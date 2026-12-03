
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';

import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { unlink } from 'fs/promises';

import { User, UserDocument } from '../users/schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ActualizarPerfilDto } from './dto/actualizar-perfil.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
    private jwtService: JwtService,
  ) {}

  // REGISTRO DE USUARIOS

  async register(dto: RegisterDto, file?: Express.Multer.File) {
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

      return this.toPublic(user);
    } catch (error) {
      await this.borrarArchivo(file);
      throw error;
    }
  }

  // INICIO DE SESIÓN

  async login(dto: LoginDto) {
    const identificador = dto.identificador.trim();

    const user = await this.userModel.findOne({
      $or: [
        { correo: identificador.toLowerCase() },
        { nombreUsuario: identificador },
      ],
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const passwordValida = await bcrypt.compare(
      dto.password,
      user.password,
    );

    if (!passwordValida) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    // Impide iniciar sesión a usuarios deshabilitados.
    if (!user.activo) {
      throw new ForbiddenException(
        'Tu usuario está deshabilitado. Comunicate con un administrador.',
      );
    }

    // Incrementa la cantidad de inicios de sesión exitosos.
    await this.userModel.updateOne(
      { _id: user._id },
      { $inc: { cantidadIniciosSesion: 1 } },
    );

    const token = await this.jwtService.signAsync({
      sub: user.id,
      correo: user.correo,
      nombreUsuario: user.nombreUsuario,
      perfil: user.perfil,
    });

    return {
      token,
      user: this.toPublic(user),
    };
  }

  // ACTUALIZAR PERFIL

  async actualizarPerfil(id: string, dto: ActualizarPerfilDto) {
    const enUso = await this.userModel.exists({
      nombreUsuario: dto.nombreUsuario,
      _id: { $ne: id },
    });

    if (enUso) {
      throw new ConflictException(
        'El nombre de usuario ya está en uso',
      );
    }

    const usuario = await this.userModel
      .findByIdAndUpdate(
        id,
        { nombreUsuario: dto.nombreUsuario },
        { new: true },
      )
      .select('-password')
      .lean();

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return usuario;
  }

  // CONVERTIR USUARIO A RESPUESTA PÚBLICA

  private toPublic(user: UserDocument) {
    const { password, __v, ...rest } = user.toObject();
    return rest;
  }

  // ELIMINAR ARCHIVO SI FALLA EL REGISTRO

  private async borrarArchivo(file?: Express.Multer.File) {
    if (!file) return;

    await unlink(file.path).catch(() => undefined);
  }
}
