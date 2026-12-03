
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { Post, PostDocument } from '../posts/schemas/post.schema';
import {
  Comentario,
  ComentarioDocument,
} from '../posts/schemas/comentario.schema';

@Injectable()
export class StatsService {

  constructor(
    @InjectModel(Post.name)
    private readonly postModel: Model<PostDocument>,

    @InjectModel(Comentario.name)
    private readonly comentarioModel: Model<ComentarioDocument>,
  ) {}

  // Validar y obtener el rango de fechas
  private obtenerRango(desde: string, hasta: string) {

    const inicio = new Date(`${desde}T00:00:00.000Z`);
    const fin = new Date(`${hasta}T00:00:00.000Z`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(desde) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(hasta) ||
      Number.isNaN(inicio.getTime()) ||
      Number.isNaN(fin.getTime()) ||
      inicio.toISOString().slice(0, 10) !== desde ||
      fin.toISOString().slice(0, 10) !== hasta ||
      inicio > fin
    ) {
      throw new BadRequestException(
        'El rango de fechas no es válido',
      );
    }

    // El límite superior exclusivo incluye todo el último día.
    fin.setUTCDate(fin.getUTCDate() + 1);

    return {
      $gte: inicio,
      $lt: fin,
    };
  }

  // Cantidad de publicaciones realizadas por usuario
  async publicacionesPorUsuario(desde: string, hasta: string) {

    const createdAt = this.obtenerRango(desde, hasta);

    return this.postModel.aggregate([
      {
        $match: {
          activo: true,
          createdAt,
        },
      },
      {
        $group: {
          _id: '$autor',
          cantidad: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'usuario',
        },
      },
      {
        $unwind: '$usuario',
      },
      {
        $project: {
          _id: 0,
          usuarioId: '$_id',
          nombre: '$usuario.nombre',
          apellido: '$usuario.apellido',
          nombreUsuario: '$usuario.nombreUsuario',
          cantidad: 1,
        },
      },
      {
        $sort: {
          cantidad: -1,
        },
      },
    ]);
  }

  // Cantidad total de comentarios
  async cantidadComentarios(desde: string, hasta: string) {

    const createdAt = this.obtenerRango(desde, hasta);

    const total = await this.comentarioModel.countDocuments({
      activo: true,
      createdAt,
    });

    return {
      total,
    };
  }

  // Cantidad de comentarios agrupados por publicación
  async comentariosPorPublicacion(desde: string, hasta: string) {

    const createdAt = this.obtenerRango(desde, hasta);

    return this.comentarioModel.aggregate([
      {
        $match: {
          activo: true,
          createdAt,
        },
      },
      {
        $group: {
          _id: '$publicacion',
          cantidad: {
            $sum: 1,
          },
        },
      },
      {
        $lookup: {
          from: this.postModel.collection.name,
          let: {
            publicacionId: '$_id',
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: [
                    { $toString: '$_id' },
                    { $toString: '$$publicacionId' },
                  ],
                },
              },
            },
          ],
          as: 'publicacion',
        },
      },
      {
        $unwind: '$publicacion',
      },
      {
        $match: {
          'publicacion.activo': true,
        },
      },
      {
        $project: {
          _id: 0,
          publicacionId: {
            $toString: '$publicacion._id',
          },
          titulo: '$publicacion.titulo',
          cantidad: 1,
        },
      },
      {
        $sort: {
          cantidad: -1,
        },
      },
    ]);
  }
}
