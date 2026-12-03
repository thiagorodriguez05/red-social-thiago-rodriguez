import { IsString, Matches } from 'class-validator';

export class ActualizarPerfilDto {
  @IsString()
  @Matches(/^[a-zA-Z0-9_.]{3,20}$/, {
    message: 'El nombre de usuario debe tener entre 3 y 20 caracteres (letras, números, _ o .)',
  })
  nombreUsuario: string;
}
