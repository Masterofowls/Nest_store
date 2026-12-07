import { describe, expect, it } from "vitest";
import { catalogHref } from "./catalogHref";

const categoryId = "00000000-0000-4000-8000-000000000003";
const brandId = "00000000-0000-4000-8000-000000000004";

describe("catalogHref", () => {
    it("builds category, brand and attribute filters", () => {
        expect(catalogHref({ categoryId })).toBe(
            `/catalog?category=${categoryId}`,
        );
        expect(catalogHref({ brandId })).toBe(`/catalog?brands=${brandId}`);
        expect(
            catalogHref({
                categoryId,
                attribute: { slug: "chip", value: "A19 Pro" },
            }),
        ).toBe(`/catalog?category=${categoryId}&attrs=chip%3AA19+Pro`);
    });

    it("skips values the catalog address cannot hold", () => {
        expect(
            catalogHref({ attribute: { slug: "ratio", value: "16:9" } }),
        ).toBe("/catalog");
    });
});
