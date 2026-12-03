import { IsDateString, IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString() @IsNotEmpty() nombre: string;
  @IsString() @IsNotEmpty() apellido: string;
  @IsEmail({}, { message: 'El correo no es válido' }) correo: string;
  @IsString() @MinLength(3) @MaxLength(20) nombreUsuario: string;

  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @Matches(/^(?=.*[A-Z])(?=.*\d).+$/, { message: 'La contraseña debe tener una mayúscula y un número' })
  password: string;

  @IsDateString() fechaNacimiento: string;
  @IsOptional() @IsString() @MaxLength(300) descripcion?: string;
}
