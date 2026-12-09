import { Type } from 'class-transformer';
import { IsIn, IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';

export const ORDENES_PUBLICACIONES = ['fecha', 'likes', 'guardados', 'compartidos'] as const;
export type OrdenPublicaciones = (typeof ORDENES_PUBLICACIONES)[number];

export class ListPostsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;

  @IsOptional()
  @IsMongoId()
  usuario?: string;

  @IsOptional()
  @IsIn(ORDENES_PUBLICACIONES)
  orden: OrdenPublicaciones = 'fecha';
}
