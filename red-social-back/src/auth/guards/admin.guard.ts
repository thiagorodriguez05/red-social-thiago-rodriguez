import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { TokenPayload } from '../token-payload.interface';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ user?: TokenPayload }>();
    if (req.user?.perfil !== 'administrador') {
      throw new ForbiddenException('Solo un administrador puede realizar esta acción');
    }
    return true;
  }
}
