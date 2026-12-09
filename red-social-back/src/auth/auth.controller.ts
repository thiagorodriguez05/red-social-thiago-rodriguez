import {
  Body, Controller, HttpCode, HttpStatus, Patch, Post, UploadedFile, UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ActualizarPerfilDto } from './dto/actualizar-perfil.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UsuarioActual } from './decorators/usuario-actual.decorator';
import type { TokenPayload } from './token-payload.interface';
import { imageStorage } from '../common/upload.config';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @UseInterceptors(FileInterceptor('imagenPerfil', imageStorage))
  register(@Body() dto: RegisterDto, @UploadedFile() file?: Express.Multer.File) {
    return this.authService.register(dto, file);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // Acepta JSON (solo nombre) o multipart/form-data (nombre y/o foto)
  @Patch('perfil')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('imagenPerfil', imageStorage))
  actualizarPerfil(
    @UsuarioActual() usuario: TokenPayload,
    @Body() dto: ActualizarPerfilDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.authService.actualizarPerfil(usuario.sub, dto, file);
  }
}
