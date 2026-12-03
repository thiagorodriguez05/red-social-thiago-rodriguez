import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PostDocument = HydratedDocument<Post>;

@Schema({ timestamps: true })
export class Post {
  @Prop({ required: true, trim: true, maxlength: 120 })
  titulo: string;

  @Prop({ required: true, trim: true, maxlength: 2000 })
  descripcion: string;

  @Prop({ default: '' })
  imagen: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  autor: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
  likes: Types.ObjectId[];

  @Prop({ default: true })
  activo: boolean; // false = baja lógica
}

export const PostSchema = SchemaFactory.createForClass(Post);
