
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { AuthModule } from '../auth/auth.module';

import { User, UserSchema } from './schemas/user.schema';
import { Visita, VisitaSchema } from './schemas/visita.schema';

import { UsersController } from './users.controller';
import { PublicProfilesController } from './public-profiles.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Visita.name, schema: VisitaSchema },
    ]),
  ],
  controllers: [
    UsersController,
    PublicProfilesController,
  ],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
