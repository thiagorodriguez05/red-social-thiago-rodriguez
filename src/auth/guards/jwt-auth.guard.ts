
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { TokenPayload } from '../token-payload.interface';
import { User, UserDocument } from '../../users/schemas/user.schema';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,

    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();

    const [tipo, token] = (req.headers.authorization ?? '').split(' ');

    if (tipo !== 'Bearer' || !token) {
      throw new UnauthorizedException('Falta el token de acceso');
    }

    try {
      const payload =
        await this.jwtService.verifyAsync<TokenPayload>(token);

      if (!Types.ObjectId.isValid(payload.sub)) {
        throw new UnauthorizedException('El token no es válido');
      }

      const user = await this.userModel
        .findById(payload.sub)
        .select('_id activo');

      if (!user) {
        throw new UnauthorizedException('El usuario no existe');
      }

      if (!user.activo) {
        throw new ForbiddenException(
          'Tu cuenta está deshabilitada. Comunicate con un administrador.',
        );
      }

      req.user = payload;

      return true;
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }

      throw new UnauthorizedException(
        'El token no es válido o ya venció',
      );
    }
  }
}
