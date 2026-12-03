
import {
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsuarioActual } from '../auth/decorators/usuario-actual.decorator';
import type { TokenPayload } from '../auth/token-payload.interface';

import { UsersService } from './users.service';

@Controller('usuarios')
@UseGuards(JwtAuthGuard)
export class PublicProfilesController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id/perfil')
  obtenerPerfil(@Param('id') id: string) {
    return this.usersService.obtenerPerfilPublico(id);
  }

  @Post(':id/visitas')
  registrarVisita(
    @Param('id') id: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.usersService.registrarVisitaPerfil(
      id,
      usuario.sub,
    );
  }
}
