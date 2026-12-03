import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { TokenPayload } from '../token-payload.interface';

export const UsuarioActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TokenPayload => ctx.switchToHttp().getRequest().user,
);
