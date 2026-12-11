import { Test } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import sharp from 'sharp';
import { AvatarService } from './avatar.service';
import { ImageCleanupService } from './image-cleanup.service';
import { StorageService } from './storage.service';
import { DatabaseService } from '../db/database/database.service';
import { queryMock } from '../../test/query.mock';

function writeQuery<T>(rows: T[]) {
  const query = Object.assign(queryMock(rows), {
    onConflictDoNothing: jest.fn(),
  });
  query.onConflictDoNothing.mockReturnValue(query);
  return query;
}

describe('AvatarService', () => {
  let service: AvatarService;
  let bytes: Buffer;
  const userId = 'user_123';
  const account = {
    id: userId,
    name: 'Buyer',
    email: 'buyer@example.test',
    emailVerified: true,
    image: 'https://storage.example.test/avatar.webp',
    isAdmin: false,
  };
  const cleanup = { flush: jest.fn() };
  const storage = {
    bucket: 'product-images',
    publicUrl: jest.fn(),
    upload: jest.fn(),
  };
  const tx = { update: jest.fn(), delete: jest.fn() };
  const db = {
    insert: jest.fn(),
    update: jest.fn(),
    transaction: jest.fn((run: (transaction: typeof tx) => Promise<unknown>) =>
      run(tx),
    ),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    bytes = await sharp({
      create: { width: 2, height: 2, channels: 3, background: 'blue' },
    })
      .png()
      .toBuffer();
    cleanup.flush.mockResolvedValue({ removed: 0 });
    storage.publicUrl.mockReturnValue(account.image);
    storage.upload.mockResolvedValue(undefined);
    db.insert.mockReturnValue(writeQuery([]));
    tx.update.mockReturnValue(queryMock([account]));
    tx.delete.mockReturnValue(queryMock([]));
    db.update.mockReturnValue(queryMock([account]));
    const module = await Test.createTestingModule({
      providers: [
        AvatarService,
        { provide: DatabaseService, useValue: { db } },
        { provide: StorageService, useValue: storage },
        { provide: ImageCleanupService, useValue: cleanup },
      ],
    }).compile();
    service = module.get(AvatarService);
  });

  it('stores a WebP avatar under the user folder and clears its reservation', async () => {
    await expect(service.upload(userId, bytes)).resolves.toEqual(account);

    const [path, buffer] = storage.upload.mock.calls[0] as [string, Buffer];
    expect(path).toMatch(/^avatars\/user_123\/[0-9a-f-]{36}\.webp$/);
    expect((await sharp(buffer).metadata()).format).toBe('webp');
    const reservation = db.insert.mock.results[0].value as ReturnType<
      typeof writeQuery
    >;
    expect(reservation.values).toHaveBeenCalledWith(
      expect.objectContaining({ bucket: 'product-images', path }),
    );
    const update = tx.update.mock.results[0].value as ReturnType<
      typeof queryMock
    >;
    expect(update.set).toHaveBeenCalledWith(
      expect.objectContaining({
        image: account.image,
        avatarBucket: 'product-images',
        avatarPath: path,
      }),
    );
    expect(tx.delete).toHaveBeenCalled();
    expect(cleanup.flush).toHaveBeenCalled();
  });

  it('rejects unsupported content before touching storage', async () => {
    await expect(
      service.upload(userId, Buffer.from('not an image')),
    ).rejects.toThrow();
    expect(storage.upload).not.toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it('leaves the reservation for cleanup when the account is gone', async () => {
    tx.update.mockReturnValue(queryMock([]));
    await expect(service.upload(userId, bytes)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(tx.delete).not.toHaveBeenCalled();
    expect(cleanup.flush).toHaveBeenCalled();
  });

  it('removes the avatar fields', async () => {
    await service.remove(userId);
    const update = db.update.mock.results[0].value as ReturnType<
      typeof queryMock
    >;
    expect(update.set).toHaveBeenCalledWith(
      expect.objectContaining({
        image: null,
        avatarBucket: null,
        avatarPath: null,
      }),
    );
    expect(cleanup.flush).toHaveBeenCalled();
  });

  it('reports a missing account on removal', async () => {
    db.update.mockReturnValue(queryMock([]));
    await expect(service.remove(userId)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(cleanup.flush).not.toHaveBeenCalled();
  });
});
