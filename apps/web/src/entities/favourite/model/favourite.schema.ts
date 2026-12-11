import { z } from "zod";

export const favouriteSchema = z.object({
    id: z.uuid(),
    productId: z.uuid().nullable(),
    productName: z.string(),
    createdAt: z.iso.datetime(),
    // Present on list responses; null when the product was deleted.
    price: z
        .string()
        .regex(/^\d+(\.\d{1,2})?$/)
        .nullable()
        .optional(),
    discountPercent: z.number().int().min(0).max(100).nullable().optional(),
    stockQuantity: z.number().int().nullable().optional(),
    imageUrl: z.url().nullable().optional(),
});
export const favouriteSorts = [
    "newest",
    "oldest",
    "price_asc",
    "price_desc",
    "name",
    "discount",
] as const;
export type FavouriteSort = (typeof favouriteSorts)[number];
export const favouriteListSchema = z.array(favouriteSchema);
export type Favourite = z.infer<typeof favouriteSchema>;
export type FavouriteList = z.infer<typeof favouriteListSchema>;
