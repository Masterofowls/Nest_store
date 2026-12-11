import { z } from 'zod';

// Coordinates arrive as numbers and are stored as numeric(9, 6) strings.
const latitude = z.number().finite().min(-90).max(90);
const longitude = z.number().finite().min(-180).max(180);

export const createAddressSchema = z.strictObject({
  label: z.string().trim().min(1).max(60),
  address: z.string().trim().min(5).max(300),
  lat: latitude,
  lng: longitude,
  isDefault: z.boolean().optional(),
});

export const updateAddressSchema = createAddressSchema
  .partial()
  .refine((input) => Object.keys(input).length > 0, {
    message: 'Provide at least one field to update',
  });

export const emptyAddressBodySchema = z.strictObject({}).optional();

export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
