import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, count, desc, eq, inArray } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../db/database/database.service';
import { products, ratingImages, ratings, storageCleanup } from '../db/schema';
import { ImageCleanupService } from './image-cleanup.service';
import { prepareImage } from './image-validation';
import { StorageService } from './storage.service';

export const maximumRatingImages = 5;
// The product gallery shows at most this many review photos.
const galleryLimit = 30;

const publicFields = {
  id: ratingImages.id,
  ratingId: ratingImages.ratingId,
  url: ratingImages.url,
  createdAt: ratingImages.createdAt,
};

@Injectable()
export class RatingImagesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
    private readonly cleanup: ImageCleanupService,
  ) {}

  // Ready photos from every review of the product, newest first.
  async listForProduct(productId: string) {
    const [product] = await this.database.db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.id, productId));
    if (!product) throw new NotFoundException('Product not found');
    return this.database.db
      .select(publicFields)
      .from(ratingImages)
      .innerJoin(ratings, eq(ratings.id, ratingImages.ratingId))
      .where(
        and(eq(ratings.productId, productId), eq(ratingImages.status, 'ready')),
      )
      .orderBy(desc(ratingImages.createdAt), desc(ratingImages.id))
      .limit(galleryLimit);
  }

  async upload(userId: string, ratingId: string, bytes: Buffer) {
    const buffer = await prepareImage(bytes);
    const id = randomUUID();
    const path = `ratings/${ratingId}/${id}.webp`;
    const bucket = this.storage.bucket;
    const url = this.storage.publicUrl(path);
    await this.cleanup.flush();
    await this.database.db.transaction(async (tx) => {
      const [rating] = await tx
        .select({ id: ratings.id })
        .from(ratings)
        .where(and(eq(ratings.id, ratingId), eq(ratings.userId, userId)))
        .for('update');
      if (!rating) throw new NotFoundException('Rating not found');
      const [images] = await tx
        .select({ total: count() })
        .from(ratingImages)
        .where(eq(ratingImages.ratingId, ratingId));
      if (images.total >= maximumRatingImages)
        throw new ConflictException(
          `A review can have at most ${maximumRatingImages} photos`,
        );
      await tx.insert(ratingImages).values({ id, ratingId, bucket, path, url });
      await tx
        .insert(storageCleanup)
        .values({ bucket, path, notBefore: new Date(Date.now() + 60_000) })
        .onConflictDoNothing();
    });
    try {
      await this.storage.upload(path, buffer);
      return await this.database.db.transaction(async (tx) => {
        const [image] = await tx
          .update(ratingImages)
          .set({ status: 'ready' })
          .where(eq(ratingImages.id, id))
          .returning(publicFields);
        if (!image)
          throw new NotFoundException('Rating was deleted during upload');
        await tx
          .delete(storageCleanup)
          .where(
            and(
              eq(storageCleanup.bucket, bucket),
              eq(storageCleanup.path, path),
            ),
          );
        return image;
      });
    } catch (error) {
      await this.database.db
        .delete(ratingImages)
        .where(eq(ratingImages.id, id));
      await this.database.db
        .insert(storageCleanup)
        .values({ bucket, path, notBefore: new Date(Date.now() + 60_000) })
        .onConflictDoNothing();
      await this.cleanup.flush();
      throw error;
    }
  }

  async delete(userId: string, ratingId: string, imageId: string) {
    const deleted = await this.database.db
      .delete(ratingImages)
      .where(
        and(
          eq(ratingImages.id, imageId),
          eq(ratingImages.ratingId, ratingId),
          inArray(
            ratingImages.ratingId,
            this.database.db
              .select({ id: ratings.id })
              .from(ratings)
              .where(and(eq(ratings.id, ratingId), eq(ratings.userId, userId))),
          ),
        ),
      )
      .returning({ id: ratingImages.id });
    if (deleted.length === 0)
      throw new NotFoundException('Review photo not found');
    await this.cleanup.flush();
  }
}
