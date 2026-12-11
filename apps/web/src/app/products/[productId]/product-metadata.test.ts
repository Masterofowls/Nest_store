import { describe, expect, it } from "vitest";
import type { ProductDetail } from "@/entities/product/model/product.schema";
import {
    productBreadcrumbs,
    productMetaDescription,
    productStructuredData,
    serializeStructuredData,
} from "./product-metadata";

const product: ProductDetail = {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Nothing Phone (1)",
    description: "OLED display",
    sellerId: "00000000-0000-4000-8000-000000000002",
    categoryId: "00000000-0000-4000-8000-000000000003",
    stockQuantity: 4,
    discountPercent: 25,
    price: "399.00",
    imageUrl: "https://upload.wikimedia.org/a.jpg",
    brand: { id: "00000000-0000-4000-8000-000000000004", name: "Nothing" },
    averageRating: 4.5,
    ratingCount: 2,
    attributes: [],
    variants: [],
};

describe("productStructuredData", () => {
    it("describes the discounted offer, brand, image and rating", () => {
        expect(productStructuredData(product)).toMatchObject({
            "@type": "Product",
            name: "Nothing Phone (1)",
            image: ["https://upload.wikimedia.org/a.jpg"],
            brand: { name: "Nothing" },
            offers: {
                price: "299.25",
                availability: "https://schema.org/InStock",
            },
            aggregateRating: { ratingValue: 4.5, reviewCount: 2 },
        });
    });

    it("omits missing fields and marks sold-out products", () => {
        const data = productStructuredData({
            ...product,
            description: null,
            imageUrl: null,
            brand: null,
            ratingCount: 0,
            stockQuantity: 0,
        });
        expect(data).not.toHaveProperty("image");
        expect(data).not.toHaveProperty("brand");
        expect(data).not.toHaveProperty("aggregateRating");
        expect(data.offers.availability).toBe("https://schema.org/OutOfStock");
    });
});

describe("productMetaDescription", () => {
    it("falls back to the name and shortens long text", () => {
        expect(productMetaDescription({ ...product, description: " " })).toBe(
            "Buy Nothing Phone (1).",
        );
        const long = productMetaDescription({
            ...product,
            description: "a".repeat(300),
        });
        expect(long).toHaveLength(160);
        expect(long.endsWith("…")).toBe(true);
    });
});

it("escapes angle brackets in serialized data", () => {
    expect(serializeStructuredData({ name: "</script>" })).toBe(
        '{"name":"\u003c/script>"}',
    );
});

describe("productBreadcrumbs", () => {
    it("links home, catalog and the product's canonical path", () => {
        const data = productBreadcrumbs(
            { ...product, slug: "nothing-phone-1" },
            "https://shop.example",
        );
        expect(data.itemListElement.map((item) => item.item)).toEqual([
            "https://shop.example/",
            "https://shop.example/catalog",
            "https://shop.example/products/nothing-phone-1",
        ]);
        expect(data.itemListElement[2]).toMatchObject({
            position: 3,
            name: "Nothing Phone (1)",
        });
    });
});
