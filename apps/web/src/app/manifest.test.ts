import { describe, expect, it } from "vitest";
import manifest from "./manifest";

describe("manifest", () => {
    it("describes an installable standalone app with maskable icons", () => {
        const result = manifest();
        expect(result).toMatchObject({
            start_url: "/",
            display: "standalone",
            theme_color: "#1250f0",
        });
        const sizes = result.icons?.map((icon) => icon.sizes);
        expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
        expect(result.icons?.some((icon) => icon.purpose === "maskable")).toBe(
            true,
        );
    });
});
