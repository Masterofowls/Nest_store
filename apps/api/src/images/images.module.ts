import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DbModule } from '../db/db.module';
import { SellersModule } from '../sellers/sellers.module';
import {
  AdminImagesController,
  AvatarController,
  ImagesController,
  ImageCleanupController,
  ProductReviewImagesController,
  RatingImagesController,
} from './images.controller';
import { RatingImagesService } from './rating-images.service';
import { AvatarService } from './avatar.service';
import { ImagesService } from './images.service';
import { ImageCleanupService } from './image-cleanup.service';
import { StorageService } from './storage.service';

@Module({
  imports: [AuthModule, DbModule, SellersModule],
  controllers: [
    ImagesController,
    AdminImagesController,
    ImageCleanupController,
    RatingImagesController,
    ProductReviewImagesController,
    AvatarController,
  ],
  providers: [
    ImagesService,
    ImageCleanupService,
    RatingImagesService,
    AvatarService,
    StorageService,
  ],
})
export class ImagesModule {}
