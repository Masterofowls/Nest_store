import { afterEach, describe, expect, it, vi } from "vitest";
import { siteUrl } from "./site-url";

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("siteUrl", () => {
    it("prefers NEXT_PUBLIC_SITE_URL and drops any path", () => {
        vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://shop.example/some/path");
        vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "other.example");
        expect(siteUrl().href).toBe("https://shop.example/");
    });

    it("falls back to the Vercel production host", () => {
        vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
        vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "nest.example");
        expect(siteUrl().href).toBe("https://nest.example/");
    });

    it("ignores unsupported schemes and uses localhost", () => {
        vi.stubEnv("NEXT_PUBLIC_SITE_URL", "javascript:alert(1)");
        vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
        expect(siteUrl().href).toBe("http://localhost:3000/");
    });
});
