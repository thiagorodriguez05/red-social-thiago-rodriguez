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

@Controller('usuarios')
@UseGuards(JwtAuthGuard, AdminGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('estadisticas/visitas')
  obtenerEstadisticasVisitas() {
    return this.usersService.obtenerEstadisticasVisitas();
  }

  @Get()
  listar() {
    return this.usersService.listar();
  }

  @Post()
  @UseInterceptors(FileInterceptor('imagenPerfil', imageStorage))
  crear(
    @Body() dto: CrearUsuarioDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.usersService.crear(dto, file);
  }

  // Baja lógica
  @Delete(':id')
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
  @HttpCode(HttpStatus.OK)
  habilitar(@Param('id') id: string) {
    return this.usersService.cambiarEstado(id, true);
  }
}