import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NewsArticle } from './entities/news-article.entity';
import { Announcement } from './entities/announcement.entity';
import { NewsService } from './news.service';
import {
  NewsController,
  AnnouncementsController,
  AdminNewsController,
  AdminAnnouncementsController,
} from './news.controller';

@Module({
  imports: [TypeOrmModule.forFeature([NewsArticle, Announcement])],
  controllers: [
    NewsController,
    AnnouncementsController,
    AdminNewsController,
    AdminAnnouncementsController,
  ],
  providers: [NewsService],
  exports: [NewsService],
})
export class NewsModule {}
