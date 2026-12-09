import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { ListPostsDto } from './dto/list-posts.dto';
import { CompartirPublicacionDto } from './dto/compartir-publicacion.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { UsuarioActual } from '../auth/decorators/usuario-actual.decorator';
import type { TokenPayload } from '../auth/token-payload.interface';

import { imageStorage } from '../common/upload.config';

@Controller('publicaciones')
@UseGuards(JwtAuthGuard)
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  // Crear una publicación
  @Post()
  @UseInterceptors(FileInterceptor('imagen', imageStorage))
  crear(
    @Body() dto: CreatePostDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.postsService.crear(dto, usuario.sub, file);
  }

  // Listar publicaciones (orden: fecha | likes | guardados | compartidos)
  @Get()
  listar(
    @Query() query: ListPostsDto,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.postsService.listar(query, usuario.sub);
  }

  // Guardados del usuario
  @Get('guardados')
  listarGuardados(
    @Query() query: ListPostsDto,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.postsService.listarGuardados(query, usuario.sub);
  }

  // Publicaciones compartidas conmigo, con quién las compartió
  @Get('compartidos')
  listarCompartidas(
    @Query() query: ListPostsDto,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.postsService.listarCompartidas(query, usuario.sub);
  }

  // Estadísticas: Me gusta por día (solo administradores)
  @Get('estadisticas/me-gusta-por-dia')
  @UseGuards(AdminGuard)
  obtenerMeGustaPorDia() {
    return this.postsService.obtenerMeGustaPorDia();
  }

  // Listar publicaciones de un usuario (solo administradores)
  @Get('usuario/:id')
  @UseGuards(AdminGuard)
  listarPorUsuario(@Param('id') id: string) {
    return this.postsService.listarPorUsuario(id);
  }

  // Dar me gusta
  @Post(':id/like')
  darLike(
    @Param('id') id: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.postsService.darLike(id, usuario.sub);
  }

  // Quitar me gusta
  @Delete(':id/like')
  @HttpCode(HttpStatus.OK)
  quitarLike(
    @Param('id') id: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.postsService.quitarLike(id, usuario.sub);
  }

  // Guardar publicación
  @Post(':id/guardar')
  guardar(
    @Param('id') id: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.postsService.guardar(id, usuario.sub);
  }

  // Quitar publicación de guardados
  @Delete(':id/guardar')
  @HttpCode(HttpStatus.OK)
  quitarGuardado(
    @Param('id') id: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.postsService.quitarGuardado(id, usuario.sub);
  }

  // Compartir publicación con otro usuario
  @Post(':id/compartir')
  compartir(
    @Param('id') id: string,
    @Body() dto: CompartirPublicacionDto,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.postsService.compartir(id, usuario.sub, dto);
  }

  // Eliminar publicación (autor o administrador)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  eliminar(
    @Param('id') id: string,
    @UsuarioActual() usuario: TokenPayload,
  ) {
    return this.postsService.eliminar(id, usuario);
  }
}
