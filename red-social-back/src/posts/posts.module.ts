
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { AuthModule } from '../auth/auth.module';

import { User, UserSchema } from '../users/schemas/user.schema';

import { Post, PostSchema } from './schemas/post.schema';
import { Comentario, ComentarioSchema } from './schemas/comentario.schema';
import { LikeEvent, LikeEventSchema } from '../publicaciones/schemas/like-event.schema';

import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { ComentariosController } from './comentarios.controller';
import { ComentariosService } from './comentarios.service';

@Module({
  imports: [
    AuthModule,

    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Post.name, schema: PostSchema },
      { name: Comentario.name, schema: ComentarioSchema },
      { name: LikeEvent.name, schema: LikeEventSchema },
    ]),
  ],

  controllers: [
    PostsController,
    ComentariosController,
  ],

  providers: [
    PostsService,
    ComentariosService,
  ],
})
export class PostsModule {}
