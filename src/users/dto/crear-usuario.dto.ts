import { IsIn } from 'class-validator';
import { RegisterDto } from '../../auth/dto/register.dto';

export class CrearUsuarioDto extends RegisterDto {
  @IsIn(['usuario', 'administrador'])
  perfil: 'usuario' | 'administrador';
}
