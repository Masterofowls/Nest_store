import { z } from "zod";

const coordinate = z.string().regex(/^-?\d{1,3}\.\d{1,6}$/);

export const addressSchema = z.object({
    id: z.uuid(),
    label: z.string(),
    address: z.string(),
    lat: coordinate,
    lng: coordinate,
    isDefault: z.boolean(),
    createdAt: z.iso.datetime(),
});
export const addressListSchema = z.array(addressSchema);

export const addressInputSchema = z.object({
    label: z
        .string()
        .trim()
        .min(1, "Enter a name for this address, for example Home.")
        .max(60, "Use at most 60 characters."),
    address: z
        .string()
        .trim()
        .min(5, "Pick a point on the map or enter the full address.")
        .max(300, "Use at most 300 characters."),
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
    isDefault: z.boolean().optional(),
});

export type DeliveryAddress = z.infer<typeof addressSchema>;
export type DeliveryAddressList = z.infer<typeof addressListSchema>;
export type DeliveryAddressInput = z.infer<typeof addressInputSchema>;
