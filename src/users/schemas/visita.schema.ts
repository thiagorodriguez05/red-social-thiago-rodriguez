
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type VisitaDocument = HydratedDocument<Visita>;

@Schema({ timestamps: true })
export class Visita {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  visitante: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  perfilVisitado: Types.ObjectId;
}

export const VisitaSchema = SchemaFactory.createForClass(Visita);
