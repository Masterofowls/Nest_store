import { afterEach, describe, expect, it, vi } from "vitest";
import { getProductDetail } from "./get-product-detail";

const detail = {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Nothing Phone (1)",
    description: "OLED display",
    sellerId: "00000000-0000-4000-8000-000000000002",
    categoryId: "00000000-0000-4000-8000-000000000003",
    stockQuantity: 4,
    discountPercent: 25,
    price: "399.00",
    attributes: [],
    variants: [],
};

function respond(status: number, body: unknown = {}) {
    return vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(Response.json(body, { status }));
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe("getProductDetail", () => {
    it("requests the encoded reference and parses the product", async () => {
        const fetchSpy = respond(200, detail);
        await expect(
            getProductDetail("http://api.test", "phone/1"),
        ).resolves.toMatchObject({ name: "Nothing Phone (1)" });
        expect(String(fetchSpy.mock.calls[0]?.[0])).toBe(
            "http://api.test/products/phone%2F1",
        );
    });

    it.each([400, 404])("returns null for HTTP %i", async (status) => {
        respond(status);
        await expect(getProductDetail("http://api.test", "x")).resolves.toBe(
            null,
        );
    });

    it("throws on other failures and malformed bodies", async () => {
        respond(503);
        await expect(getProductDetail("http://api.test", "x")).rejects.toThrow(
            "HTTP 503",
        );
        respond(200, { name: 1 });
        await expect(
            getProductDetail("http://api.test", "x"),
        ).rejects.toBeInstanceOf(Error);
    });
});
