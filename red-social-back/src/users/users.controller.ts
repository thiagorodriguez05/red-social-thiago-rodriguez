import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { UsuarioActual } from '../auth/decorators/usuario-actual.decorator';
import type { TokenPayload } from '../auth/token-payload.interface';

import { imageStorage } from '../common/upload.config';
import { UsersService } from './users.service';
import { CrearUsuarioDto } from './dto/crear-usuario.dto';

// JwtAuthGuard protege todas las rutas.
// AdminGuard se agrega solo en las rutas de administración.
@Controller('usuarios')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ===== Usuarios comunes =====

  // Lista mínima para el selector de compartir
  @Get('para-compartir')
  listarParaCompartir(@UsuarioActual() usuario: TokenPayload) {
    return this.usersService.listarParaCompartir(usuario.sub);
  }

  // Perfil público de un usuario
  @Get(':id/perfil')
  obtenerPerfil(@Param('id') id: string) {
    return this.usersService.obtenerPerfilPublico(id);
  }

  // Registrar visita a un perfil
  @Post(':id/visitas')
  registrarVisita(
    @Param('id') id: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.usersService.registrarVisitaPerfil(id, usuario.sub);
  }

  // ===== Administración =====

  @Get('estadisticas/visitas')
  @UseGuards(AdminGuard)
  obtenerEstadisticasVisitas() {
    return this.usersService.obtenerEstadisticasVisitas();
  }

  @Get()
  @UseGuards(AdminGuard)
  listar() {
    return this.usersService.listar();
  }

  @Post()
  @UseGuards(AdminGuard)
  @UseInterceptors(FileInterceptor('imagenPerfil', imageStorage))
  crear(
    @Body() dto: CrearUsuarioDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.usersService.crear(dto, file);
  }

  // Baja lógica
  @Delete(':id')
  @UseGuards(AdminGuard)
  deshabilitar(
    @Param('id') id: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    if (id === usuario.sub) {
      throw new BadRequestException(
        'No podés deshabilitar tu propio usuario',
      );
    }

    return this.usersService.cambiarEstado(id, false);
  }

  // Alta lógica
  @Post(':id/habilitar')
  @UseGuards(AdminGuard)
  @HttpCode(HttpStatus.OK)
  habilitar(@Param('id') id: string) {
    return this.usersService.cambiarEstado(id, true);
  }
}
