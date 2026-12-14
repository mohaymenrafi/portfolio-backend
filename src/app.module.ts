import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { PostsModule } from './posts/posts.module';
import { TagsModule } from './tags/tags.module';
import { JournalModule } from './journal/journal.module';
import { BriefsModule } from './briefs/briefs.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    PostsModule,
    TagsModule,
    JournalModule,
    BriefsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
