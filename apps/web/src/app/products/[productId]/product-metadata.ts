import { discountedUnitCents, formatCents } from "@/features/cart/model/money";
import {
    type ProductDetail,
    productHref,
} from "@/entities/product/model/product.schema";

const DESCRIPTION_LIMIT = 160;

export function productMetaDescription(product: ProductDetail): string {
    const text = product.description?.trim() || `Buy ${product.name}.`;
    return text.length > DESCRIPTION_LIMIT
        ? `${text.slice(0, DESCRIPTION_LIMIT - 1).trimEnd()}…`
        : text;
}

// schema.org Product data for search results; only fields the page shows.
export function productStructuredData(product: ProductDetail) {
    const price = formatCents(
        discountedUnitCents(product.price, product.discountPercent),
    ).slice(1);
    return {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        sku: product.id,
        ...(product.description ? { description: product.description } : {}),
        ...(product.imageUrl ? { image: [product.imageUrl] } : {}),
        ...(product.brand
            ? { brand: { "@type": "Brand", name: product.brand.name } }
            : {}),
        offers: {
            "@type": "Offer",
            price,
            priceCurrency: "USD",
            availability:
                product.stockQuantity > 0
                    ? "https://schema.org/InStock"
                    : "https://schema.org/OutOfStock",
        },
        ...(product.averageRating != null && product.ratingCount
            ? {
                  aggregateRating: {
                      "@type": "AggregateRating",
                      ratingValue: product.averageRating,
                      reviewCount: product.ratingCount,
                  },
              }
            : {}),
    };
}

export function productBreadcrumbs(product: ProductDetail, origin: string) {
    const items = [
        { name: "Home", url: `${origin}/` },
        { name: "Catalog", url: `${origin}/catalog` },
        { name: product.name, url: `${origin}${productHref(product)}` },
    ];
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            item: item.url,
        })),
    };
}

// Escapes "<" so product text cannot close the surrounding script element.
export function serializeStructuredData(data: unknown): string {
    return JSON.stringify(data).replace(/</g, "\u003c");
}
