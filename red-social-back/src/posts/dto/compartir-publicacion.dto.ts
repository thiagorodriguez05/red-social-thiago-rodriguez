import { IsMongoId } from 'class-validator';

export class CompartirPublicacionDto {
  @IsMongoId({ message: 'El destinatario no es válido' })
  destinatarioId: string;
}
