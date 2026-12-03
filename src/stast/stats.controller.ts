
import {
  Controller,
  Get,
  Query,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';

import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsuarioActual } from '../auth/decorators/usuario-actual.decorator';
import type { TokenPayload } from '../auth/token-payload.interface';

@Controller('stats')
@UseGuards(JwtAuthGuard)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  private verificarAdministrador(usuario: TokenPayload) {
    if (usuario.perfil !== 'administrador') {
      throw new ForbiddenException(
        'No tenés permisos para consultar las estadísticas',
      );
    }
  }

  @Get('publicaciones-por-usuario')
  publicacionesPorUsuario(
    @Query('desde') desde: string,
    @Query('hasta') hasta: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    this.verificarAdministrador(usuario);
    return this.statsService.publicacionesPorUsuario(desde, hasta);
  }

  @Get('cantidad-comentarios')
  cantidadComentarios(
    @Query('desde') desde: string,
    @Query('hasta') hasta: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    this.verificarAdministrador(usuario);
    return this.statsService.cantidadComentarios(desde, hasta);
  }

  @Get('comentarios-por-publicacion')
  comentariosPorPublicacion(
    @Query('desde') desde: string,
    @Query('hasta') hasta: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    this.verificarAdministrador(usuario);
    return this.statsService.comentariosPorPublicacion(desde, hasta);
  }
}
