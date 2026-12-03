import { IsString, Length } from 'class-validator';

export class CrearComentarioDto {
  @IsString()
  @Length(1, 500, { message: 'El comentario debe tener entre 1 y 500 caracteres' })
  texto: string;
}
