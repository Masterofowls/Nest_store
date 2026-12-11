import { z } from 'zod';
import { paginationFields } from '../common/pagination.schema';

export const checkoutKeySchema = z
  .uuid()
  .transform((value) => value.toLowerCase());
// Without itemIds the whole cart is bought; with them, only those cart items.
export const checkoutBodySchema = z
  .strictObject({
    itemIds: z
      .array(z.uuid())
      .min(1)
      .max(100)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Item IDs must be unique',
      })
      .optional(),
    delivery: z
      .strictObject({
        method: z.enum(['courier', 'pickup']),
        address: z.string().trim().min(5).max(300),
        lat: z.number().finite().min(-90).max(90),
        lng: z.number().finite().min(-180).max(180),
      })
      .optional(),
    // Test payments only: no card number reaches the server, just the method
    // and, for cards, the last four digits shown on the receipt.
    payment: z
      .discriminatedUnion('method', [
        z.strictObject({
          method: z.literal('card'),
          cardLast4: z.string().regex(/^\d{4}$/),
        }),
        z.strictObject({ method: z.literal('sbp') }),
        z.strictObject({ method: z.literal('cash') }),
      ])
      .optional(),
  })
  .default({});
export type CheckoutBody = z.infer<typeof checkoutBodySchema>;
export type CheckoutDetails = Pick<CheckoutBody, 'delivery' | 'payment'>;
export const cancelOrderSchema = z.strictObject({
  status: z.literal('cancelled'),
});
export const orderQuerySchema = z.strictObject({
  page: paginationFields.page,
  limit: paginationFields.limit,
  status: z.enum(['pending', 'cancelled']).optional(),
});
export type OrderQuery = z.infer<typeof orderQuerySchema>;
