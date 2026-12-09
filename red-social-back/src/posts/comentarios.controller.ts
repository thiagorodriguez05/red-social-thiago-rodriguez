import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { ComentariosService } from './comentarios.service';
import { CrearComentarioDto } from './dto/crear-comentario.dto';
import { EditarComentarioDto } from './dto/editar-comentario.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsuarioActual } from '../auth/decorators/usuario-actual.decorator';
import type { TokenPayload } from '../auth/token-payload.interface';

@Controller()
export class ComentariosController {
  constructor(private readonly comentariosService: ComentariosService) {}

  @Post('publicaciones/:id/comentarios')
  @UseGuards(JwtAuthGuard)
  crear(
    @Param('id') id: string,
    @UsuarioActual() usuario: TokenPayload,
    @Body() dto: CrearComentarioDto,
  ) {
    return this.comentariosService.crear(id, usuario.sub, dto);
  }

  @Get('publicaciones/:id/comentarios')
  @UseGuards(JwtAuthGuard)
  listar(
    @Param('id') id: string,
    @Query('offset') offset?: string,
    @Query('limit') limit?: string,
  ) {
    return this.comentariosService.listar(
      id,
      Math.max(0, Number(offset) || 0),
      Math.min(50, Math.max(1, Number(limit) || 5)),
    );
  }

  @Patch('comentarios/:id')
  @UseGuards(JwtAuthGuard)
  editar(
    @Param('id') id: string,
    @UsuarioActual() usuario: TokenPayload,
    @Body() dto: EditarComentarioDto,
  ) {
    return this.comentariosService.editar(id, usuario, dto);
  }

  @Delete('comentarios/:id')
  @UseGuards(JwtAuthGuard)
  eliminar(@Param('id') id: string, @UsuarioActual() usuario: TokenPayload) {
    return this.comentariosService.eliminar(id, usuario);
  }
}
