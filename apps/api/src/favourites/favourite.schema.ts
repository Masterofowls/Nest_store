import { z } from 'zod';
import { paginationFields } from '../common/pagination.schema';

export const favouriteSorts = [
  'newest',
  'oldest',
  'price_asc',
  'price_desc',
  'name',
  'discount',
] as const;
export const favouriteQuerySchema = z.strictObject({
  ...paginationFields,
  sort: z.enum(favouriteSorts).default('newest'),
  inStock: z.enum(['true', 'false']).optional(),
});
export const createFavouriteSchema = z.strictObject({
  productId: z.uuid(),
});
export const emptyFavouriteBodySchema = z.strictObject({}).optional();
export type FavouriteQuery = z.infer<typeof favouriteQuerySchema>;
export type CreateFavouriteInput = z.infer<typeof createFavouriteSchema>;
