import { Suspense } from "react";
import type { Metadata } from "next";
import { z } from "zod";
import Catalog from "@/components/Catalog";
import {
    parseAttributeSelection,
    parseBrandIds,
} from "@/features/catalog/model/facetParams";

export const metadata: Metadata = {
    title: "Catalog",
    description:
        "Browse the full catalog: filter by category, brand, price and rating, and sort by popularity or price.",
    alternates: { canonical: "/catalog" },
};

const sortSchema = z.enum([
    "popular",
    "price_asc",
    "price_desc",
    "rating",
    "newest",
]);

function readParam(value: string | string[] | undefined) {
    return typeof value === "string" ? value.trim() : "";
}

async function CatalogWithSearch({
    searchParams,
}: Pick<PageProps<"/catalog">, "searchParams">) {
    const params = await searchParams;
    const initialSearch = readParam(params.search);
    const category = readParam(params.category);
    const initialCategoryId = z.uuid().safeParse(category).success
        ? category
        : "";

    const brands = readParam(params.brands);
    const attrs = readParam(params.attrs);
    const sort = sortSchema.safeParse(readParam(params.sort));
    const initialSort = sort.success ? sort.data : "";
    const initialDiscounted = readParam(params.discounted) === "true";

    return (
        <Catalog
            key={`${initialSearch}|${initialCategoryId}|${brands}|${attrs}|${initialSort}|${initialDiscounted}`}
            initialSearch={initialSearch}
            initialCategoryId={initialCategoryId}
            initialBrandIds={parseBrandIds(brands)}
            initialAttributes={parseAttributeSelection(attrs)}
            initialSort={initialSort}
            initialDiscounted={initialDiscounted}
        />
    );
}

export default function CatalogPage({ searchParams }: PageProps<"/catalog">) {
    return (
        <main>
            <Suspense fallback={<output>Loading catalog…</output>}>
                <CatalogWithSearch searchParams={searchParams} />
            </Suspense>
        </main>
    );
}
