import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PostDocument = HydratedDocument<Post>;

// Cada vez que un usuario comparte una publicación con otro, se agrega una entrada.
@Schema({ _id: false })
export class Compartido {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  de: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  a: Types.ObjectId;

  @Prop({ default: () => new Date() })
  createdAt: Date;
}

export const CompartidoSchema = SchemaFactory.createForClass(Compartido);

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

  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
  guardadoPor: Types.ObjectId[];

  @Prop({ type: [CompartidoSchema], default: [] })
  compartidos: Compartido[];

  @Prop({ default: true })
  activo: boolean; // false = baja lógica
}

export const PostSchema = SchemaFactory.createForClass(Post);
PostSchema.index({ guardadoPor: 1 });
PostSchema.index({ 'compartidos.a': 1 });
