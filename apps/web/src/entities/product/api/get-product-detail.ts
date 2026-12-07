import {
    type ProductDetail,
    productDetailSchema,
} from "../model/product.schema";

// Returns null for an unknown product; other failures throw.
export async function getProductDetail(
    apiOrigin: string,
    reference: string,
): Promise<ProductDetail | null> {
    const url = new URL(
        `/products/${encodeURIComponent(reference)}`,
        apiOrigin,
    );
    const response = await fetch(url);
    if (response.status === 404 || response.status === 400) return null;
    if (!response.ok) {
        throw new Error(`Product request failed (HTTP ${response.status})`);
    }
    return productDetailSchema.parse(await response.json());
}
