import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";

type Classify = (url: URL, request: Request) => string | null;

// Runs public/sw.js in an isolated context with a stub worker global, then
// reads its classify() function, which is a top-level declaration there.
function loadClassify(): Classify {
    const source = readFileSync(
        resolve(__dirname, "../../../../public/sw.js"),
        "utf8",
    );
    const context = createContext({
        URL,
        self: {
            location: { origin: "https://shop.example" },
            addEventListener: () => undefined,
        },
    });
    runInContext(source, context);
    return runInContext("classify", context) as Classify;
}

const classify = loadClassify();

function kind(
    path: string,
    init: {
        mode?: string;
        method?: string;
        headers?: Record<string, string>;
    } = {},
) {
    const url = new URL(path, "https://shop.example");
    const request = {
        method: init.method ?? "GET",
        mode: init.mode ?? "cors",
        headers: new Headers(init.headers),
    } as unknown as Request;
    return classify(url, request);
}

describe("service worker routing", () => {
    it.each([
        ["/_next/static/chunks/app.js", "static"],
        ["/icons/icon-192.png", "static"],
        ["/_next/image?url=%2Fa.jpg&w=640&q=75", "image"],
        ["/backend/products?page=1", "data"],
        ["/backend/products/abc/ratings", "data"],
        ["/backend/categories", "data"],
        ["/backend/banners", "data"],
        ["/backend/sellers/abc", "data"],
    ])("caches %s as %s", (path, expected) => {
        expect(kind(path)).toBe(expected);
    });

    it.each([
        "/backend/cart",
        "/backend/orders",
        "/backend/users/me",
        "/backend/addresses",
        "/backend/favourites",
        "/backend/ratings",
        "/backend/sellers/me",
        "/backend/api/auth/get-session",
        "/backend/admin/stats",
    ])("never caches account data at %s", (path) => {
        expect(kind(path)).toBeNull();
    });

    it("keeps public pages and serves private ones from the network", () => {
        expect(kind("/", { mode: "navigate" })).toBe("page");
        expect(kind("/catalog", { mode: "navigate" })).toBe("page");
        expect(kind("/products/nothing-phone", { mode: "navigate" })).toBe(
            "page",
        );
        expect(kind("/checkout", { mode: "navigate" })).toBe("private-page");
        expect(kind("/profile", { mode: "navigate" })).toBe("private-page");
        expect(kind("/seller", { mode: "navigate" })).toBe("private-page");
    });

    it("ignores writes, other origins and React Server Component requests", () => {
        expect(kind("/backend/products", { method: "POST" })).toBeNull();
        expect(kind("https://cdn.example/a.js")).toBeNull();
        expect(kind("/catalog", { headers: { RSC: "1" } })).toBeNull();
        expect(kind("/catalog?_rsc=abc")).toBeNull();
    });
});
