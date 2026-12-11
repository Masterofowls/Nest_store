import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "./robots";

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("robots", () => {
    it("keeps private pages out and points to the sitemap", () => {
        vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://shop.example");
        const result = robots();
        const rule = Array.isArray(result.rules)
            ? result.rules[0]
            : result.rules;
        expect(rule?.disallow).toEqual(
            expect.arrayContaining(["/checkout", "/profile", "/admin"]),
        );
        expect(result.sitemap).toBe("https://shop.example/sitemap.xml");
    });
});
