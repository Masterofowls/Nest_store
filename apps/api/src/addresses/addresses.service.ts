import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '../db/database/database.service';
import { deliveryAddresses } from '../db/schema';
import type { CreateAddressInput, UpdateAddressInput } from './address.schema';

export const maximumAddresses = 10;

const publicFields = {
  id: deliveryAddresses.id,
  label: deliveryAddresses.label,
  address: deliveryAddresses.address,
  lat: deliveryAddresses.lat,
  lng: deliveryAddresses.lng,
  isDefault: deliveryAddresses.isDefault,
  createdAt: deliveryAddresses.createdAt,
};

const coordinate = (value: number) => value.toFixed(6);

@Injectable()
export class AddressesService {
  constructor(private readonly database: DatabaseService) {}

  findAll(userId: string) {
    return this.database.db
      .select(publicFields)
      .from(deliveryAddresses)
      .where(eq(deliveryAddresses.userId, userId))
      .orderBy(
        desc(deliveryAddresses.isDefault),
        asc(deliveryAddresses.createdAt),
        asc(deliveryAddresses.id),
      )
      .limit(maximumAddresses);
  }

  async create(userId: string, input: CreateAddressInput) {
    return this.database.db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: deliveryAddresses.id })
        .from(deliveryAddresses)
        .where(eq(deliveryAddresses.userId, userId))
        .for('update');
      if (existing.length >= maximumAddresses)
        throw new ConflictException(
          `You can save at most ${maximumAddresses} addresses`,
        );
      // The first address becomes the default automatically.
      const isDefault = input.isDefault ?? existing.length === 0;
      if (isDefault) {
        await tx
          .update(deliveryAddresses)
          .set({ isDefault: false })
          .where(eq(deliveryAddresses.userId, userId));
      }
      const [created] = await tx
        .insert(deliveryAddresses)
        .values({
          userId,
          label: input.label,
          address: input.address,
          lat: coordinate(input.lat),
          lng: coordinate(input.lng),
          isDefault,
        })
        .returning(publicFields);
      return created;
    });
  }

  async update(userId: string, id: string, input: UpdateAddressInput) {
    return this.database.db.transaction(async (tx) => {
      if (input.isDefault) {
        await tx
          .update(deliveryAddresses)
          .set({ isDefault: false })
          .where(eq(deliveryAddresses.userId, userId));
      }
      const [updated] = await tx
        .update(deliveryAddresses)
        .set({
          label: input.label,
          address: input.address,
          lat: input.lat === undefined ? undefined : coordinate(input.lat),
          lng: input.lng === undefined ? undefined : coordinate(input.lng),
          isDefault: input.isDefault,
        })
        .where(
          and(
            eq(deliveryAddresses.id, id),
            eq(deliveryAddresses.userId, userId),
          ),
        )
        .returning(publicFields);
      if (!updated) throw new NotFoundException('Address not found');
      return updated;
    });
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.database.db.transaction(async (tx) => {
      const [deleted] = await tx
        .delete(deliveryAddresses)
        .where(
          and(
            eq(deliveryAddresses.id, id),
            eq(deliveryAddresses.userId, userId),
          ),
        )
        .returning({ isDefault: deliveryAddresses.isDefault });
      if (!deleted) throw new NotFoundException('Address not found');
      if (!deleted.isDefault) return;
      const [next] = await tx
        .select({ id: deliveryAddresses.id })
        .from(deliveryAddresses)
        .where(eq(deliveryAddresses.userId, userId))
        .orderBy(asc(deliveryAddresses.createdAt), asc(deliveryAddresses.id))
        .limit(1);
      if (next) {
        await tx
          .update(deliveryAddresses)
          .set({ isDefault: true })
          .where(eq(deliveryAddresses.id, next.id));
      }
    });
  }
}
