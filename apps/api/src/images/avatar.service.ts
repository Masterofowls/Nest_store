import { Injectable, UnauthorizedException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../db/database/database.service';
import { storageCleanup, user } from '../db/schema';
import { ImageCleanupService } from './image-cleanup.service';
import { prepareImage } from './image-validation';
import { StorageService } from './storage.service';

const avatarFields = {
  id: user.id,
  name: user.name,
  email: user.email,
  emailVerified: user.emailVerified,
  image: user.image,
  isAdmin: user.isAdmin,
};

@Injectable()
export class AvatarService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
    private readonly cleanup: ImageCleanupService,
  ) {}

  // The upload is reserved for cleanup first, so a failed request never
  // leaves an orphaned object; the user row trigger queues the old avatar.
  async upload(userId: string, bytes: Buffer) {
    const buffer = await prepareImage(bytes);
    const bucket = this.storage.bucket;
    const path = `avatars/${userId}/${randomUUID()}.webp`;
    const url = this.storage.publicUrl(path);
    await this.database.db
      .insert(storageCleanup)
      .values({ bucket, path, notBefore: new Date(Date.now() + 60_000) })
      .onConflictDoNothing();
    await this.storage.upload(path, buffer);
    const updated = await this.database.db.transaction(async (tx) => {
      const [row] = await tx
        .update(user)
        .set({
          image: url,
          avatarBucket: bucket,
          avatarPath: path,
          updatedAt: new Date(),
        })
        .where(eq(user.id, userId))
        .returning(avatarFields);
      if (!row) return undefined;
      await tx
        .delete(storageCleanup)
        .where(
          and(eq(storageCleanup.bucket, bucket), eq(storageCleanup.path, path)),
        );
      return row;
    });
    await this.cleanup.flush();
    if (!updated)
      throw new UnauthorizedException('User account no longer exists');
    return updated;
  }

  async remove(userId: string) {
    const [updated] = await this.database.db
      .update(user)
      .set({
        image: null,
        avatarBucket: null,
        avatarPath: null,
        updatedAt: new Date(),
      })
      .where(eq(user.id, userId))
      .returning(avatarFields);
    if (!updated)
      throw new UnauthorizedException('User account no longer exists');
    await this.cleanup.flush();
  }
}
