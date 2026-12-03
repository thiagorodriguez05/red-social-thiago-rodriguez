  import { BadRequestException } from '@nestjs/common';
  import { diskStorage } from 'multer';
  import { extname } from 'path';
  import { Request } from 'express';

  export const imageStorage = {
    storage: diskStorage({
      destination: './uploads',
      filename: (
        _req: Request,
        file: Express.Multer.File,
        cb: (error: Error | null, filename: string) => void,
      ) =>
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extname(file.originalname)}`),
    }),
    fileFilter: (
      _req: Request,
      file: Express.Multer.File,
      cb: (error: Error | null, acceptFile: boolean) => void,
    ) =>
      /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)
        ? cb(null, true)
        : cb(new BadRequestException('La imagen debe ser jpg, png, webp o gif'), false),
    limits: { fileSize: 2 * 1024 * 1024 },
  };


  export const imagenUploadOptions = imageStorage;
