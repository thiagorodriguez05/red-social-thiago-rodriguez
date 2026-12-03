
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type LikeEventDocument = HydratedDocument<LikeEvent>;

@Schema({ timestamps: true })
export class LikeEvent {
  @Prop({
    type: Types.ObjectId,
    ref: 'Post',
    required: true,
  })
  publicacion: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  usuario: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  autorPublicacion: Types.ObjectId;
}

export const LikeEventSchema = SchemaFactory.createForClass(LikeEvent);
