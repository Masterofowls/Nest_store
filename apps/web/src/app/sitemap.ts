import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { parseCategoryList } from "@/entities/category/api/category.api";
import { parseProductList } from "@/entities/product/api/parse-product-list";
import { catalogHref } from "@/features/catalog/model/catalogHref";
import { serverApiOrigin } from "@/shared/config/server-api-origin";
import { siteUrl } from "@/shared/config/site-url";

// The API caps pages at 100 items; 50 pages keeps the sitemap well under the
// 50,000-URL limit while covering the current catalogue.
const PAGE_SIZE = 100;
const MAX_PAGES = 50;

async function fetchPage(api: string, path: string, page: number) {
    const url = new URL(path, api);
    url.search = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
    }).toString();
    const response = await fetch(url, {
        signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok)
        throw new Error(`${path} returned HTTP ${response.status}`);
    return response.json() as Promise<unknown>;
}

async function collect<T>(
    api: string,
    path: string,
    parse: (value: unknown) => T[],
): Promise<T[]> {
    const rows: T[] = [];
    for (let page = 1; page <= MAX_PAGES; page += 1) {
        const batch = parse(await fetchPage(api, path, page));
        rows.push(...batch);
        if (batch.length < PAGE_SIZE) break;
    }
    return rows;
}

async function loadCatalogue(api: string) {
    "use cache";
    cacheLife("hours");
    // A failing API still yields the static entries instead of a 500.
    return Promise.all([
        collect(api, "products", parseProductList).catch(() => []),
        collect(api, "categories", parseCategoryList).catch(() => []),
    ]);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const base = siteUrl();
    const absolute = (path: string) => new URL(path, base).href;
    const entries: MetadataRoute.Sitemap = [
        { url: absolute("/"), changeFrequency: "daily", priority: 1 },
        { url: absolute("/catalog"), changeFrequency: "daily", priority: 0.9 },
    ];
    const api = serverApiOrigin();
    if (api === null) return entries;
    const [products, categories] = await loadCatalogue(api);
    for (const category of categories) {
        entries.push({
            url: absolute(catalogHref({ categoryId: category.id })),
            changeFrequency: "weekly",
            priority: 0.7,
        });
    }
    for (const product of products) {
        entries.push({
            url: absolute(`/products/${product.slug ?? product.id}`),
            changeFrequency: "weekly",
            priority: 0.8,
            ...(product.imageUrl ? { images: [product.imageUrl] } : {}),
        });
    }
    return entries;
}
