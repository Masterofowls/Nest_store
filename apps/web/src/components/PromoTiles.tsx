"use client";

import Image from "next/image";
import Link from "next/link";
import type { ProductQuery } from "@/shared/api/response";
import { useGetProductsQuery } from "@/shared/api/baseApi";
import { canOptimizeImage } from "@/shared/lib/image-hosts";

type Promo = {
    title: string;
    description: string;
    href: string;
    query: ProductQuery;
    tone: "sale" | "primary" | "ink" | "success";
};

// Each tile opens the catalog with one sort or filter and shows the photo of
// the product that list would put first.
const promos: Promo[] = [
    {
        title: "Discounts",
        description: "Prices cut by the sellers",
        href: "/catalog?discounted=true&sort=popular",
        query: { discounted: "true", sort: "popular" },
        tone: "sale",
    },
    {
        title: "Bestsellers",
        description: "Most ordered by buyers",
        href: "/catalog?sort=popular",
        query: { sort: "popular" },
        tone: "primary",
    },
    {
        title: "Top rated",
        description: "Best reviewed by buyers",
        href: "/catalog?sort=rating",
        query: { sort: "rating" },
        tone: "ink",
    },
    {
        title: "New arrivals",
        description: "Just added to the store",
        href: "/catalog?sort=newest",
        query: { sort: "newest" },
        tone: "success",
    },
];

const toneClass: Record<Promo["tone"], string> = {
    sale: "bg-store-sale",
    primary: "bg-store-primary",
    ink: "bg-store-ink",
    success: "bg-store-success",
};

function PromoTile({ promo }: { promo: Promo }) {
    const { data: products } = useGetProductsQuery({
        ...promo.query,
        page: 1,
        limit: 1,
    });
    const product = products?.[0];
    const imageUrl = product?.imageUrl ?? product?.imageUrls?.[0];
    return (
        <li className="min-w-0">
            <Link
                className={`group relative flex h-full min-h-36 overflow-hidden rounded-panel p-4 text-white hover:text-white sm:min-h-44 ${toneClass[promo.tone]}`}
                href={promo.href}
            >
                <span className="relative z-[1] flex max-w-[60%] flex-col">
                    <span className="text-lg leading-tight font-bold sm:text-xl">
                        {promo.title}
                    </span>
                    <span className="mt-1 text-sm text-white/85">
                        {promo.description}
                    </span>
                </span>
                {imageUrl && (
                    <span className="absolute right-3 bottom-3 size-24 overflow-hidden rounded-tile bg-store-surface sm:size-28">
                        <Image
                            src={imageUrl}
                            alt=""
                            fill
                            sizes="112px"
                            unoptimized={!canOptimizeImage(imageUrl)}
                            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                    </span>
                )}
            </Link>
        </li>
    );
}

export default function PromoTiles() {
    return (
        <nav aria-label="Featured selections" className="mb-8">
            <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {promos.map((promo) => (
                    <PromoTile key={promo.title} promo={promo} />
                ))}
            </ul>
        </nav>
    );
}
