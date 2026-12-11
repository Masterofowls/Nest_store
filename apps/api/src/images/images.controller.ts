import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type {} from 'multer';
import { SessionGuard } from '../auth/guards/session/session.guard';
import { WriteOriginGuard } from '../auth/guards/write-origin.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { SellerGuard } from '../sellers/seller.guard';
import type { SellerRequest } from '../sellers/seller-request';
import { requestSellerId } from '../sellers/seller-request';
import { maximumImageBytes } from './image-validation';
import { ImagesService } from './images.service';
import { ImageCleanupService } from './image-cleanup.service';
import { RatingImagesService } from './rating-images.service';
import { AvatarService } from './avatar.service';
import type { SessionRequest } from '../auth/session-request';
import { sessionUserId } from '../auth/session-user-id';

@Controller('products/:productId/images')
export class ImagesController {
  constructor(private readonly images: ImagesService) {}

  @Get()
  list(@Param('productId', new ParseUUIDPipe()) productId: string) {
    return this.images.list(productId);
  }

  @Post()
  @UseGuards(SessionGuard, WriteOriginGuard, SellerGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: maximumImageBytes, files: 1, fields: 0 },
    }),
  )
  upload(
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Req() request: SellerRequest,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('An image file is required');
    return this.images.upload(productId, requestSellerId(request), file.buffer);
  }

  @Delete(':imageId')
  @HttpCode(204)
  @UseGuards(SessionGuard, WriteOriginGuard, SellerGuard)
  delete(
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Param('imageId', new ParseUUIDPipe()) imageId: string,
    @Req() request: SellerRequest,
  ) {
    return this.images.delete(productId, imageId, requestSellerId(request));
  }
}

@Controller('admin/products/:productId/images')
@UseGuards(SessionGuard, AdminGuard, WriteOriginGuard)
export class AdminImagesController {
  constructor(private readonly images: ImagesService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: maximumImageBytes, files: 1, fields: 0 },
    }),
  )
  upload(
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('An image file is required');
    return this.images.uploadAsAdmin(productId, file.buffer);
  }

  @Delete(':imageId')
  @HttpCode(204)
  delete(
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Param('imageId', new ParseUUIDPipe()) imageId: string,
  ) {
    return this.images.deleteAsAdmin(productId, imageId);
  }
}

@Controller('product-images/cleanup')
export class ImageCleanupController {
  constructor(private readonly cleanup: ImageCleanupService) {}

  @Post()
  @UseGuards(SessionGuard, WriteOriginGuard, AdminGuard)
  flush() {
    return this.cleanup.flush();
  }
}

@Controller('ratings/:ratingId/images')
@UseGuards(SessionGuard, WriteOriginGuard)
export class RatingImagesController {
  constructor(private readonly images: RatingImagesService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: maximumImageBytes, files: 1, fields: 0 },
    }),
  )
  upload(
    @Param('ratingId', new ParseUUIDPipe()) ratingId: string,
    @Req() request: SessionRequest,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('An image file is required');
    return this.images.upload(sessionUserId(request), ratingId, file.buffer);
  }

  @Delete(':imageId')
  @HttpCode(204)
  delete(
    @Param('ratingId', new ParseUUIDPipe()) ratingId: string,
    @Param('imageId', new ParseUUIDPipe()) imageId: string,
    @Req() request: SessionRequest,
  ) {
    return this.images.delete(sessionUserId(request), ratingId, imageId);
  }
}

@Controller('products/:productId/review-images')
export class ProductReviewImagesController {
  constructor(private readonly images: RatingImagesService) {}

  @Get()
  list(@Param('productId', new ParseUUIDPipe()) productId: string) {
    return this.images.listForProduct(productId);
  }
}

@Controller('users/me/avatar')
@UseGuards(SessionGuard, WriteOriginGuard)
export class AvatarController {
  constructor(private readonly avatars: AvatarService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: maximumImageBytes, files: 1, fields: 0 },
    }),
  )
  upload(
    @Req() request: SessionRequest,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('An image file is required');
    return this.avatars.upload(sessionUserId(request), file.buffer);
  }

  @Delete()
  @HttpCode(204)
  remove(@Req() request: SessionRequest) {
    return this.avatars.remove(sessionUserId(request));
  }
}
