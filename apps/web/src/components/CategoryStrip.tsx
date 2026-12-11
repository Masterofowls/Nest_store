"use client";

import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/entities/category/model/category.schema";
import {
    useGetCategoriesQuery,
    useGetProductsQuery,
} from "@/shared/api/baseApi";
import { canOptimizeImage } from "@/shared/lib/image-hosts";
import { categoryHref, groupCategories } from "./CatalogMenu";

// Each category is a round "story" with a photo of its most popular product,
// ringed in the brand blue and sale red.
function CategoryLink({ category }: { category: Category }) {
    const { data: products } = useGetProductsQuery({
        categoryId: category.id,
        sort: "popular",
        page: 1,
        limit: 1,
    });
    const imageUrl = products?.[0]?.imageUrl ?? products?.[0]?.imageUrls?.[0];
    return (
        <li className="shrink-0">
            <Link
                className="group flex w-20 flex-col items-center gap-1.5 text-center text-xs font-medium text-store-ink hover:text-store-primary sm:w-24"
                href={categoryHref(category.id)}
            >
                <span className="block rounded-full bg-[conic-gradient(from_200deg,var(--color-store-primary),var(--color-store-sale),var(--color-store-primary))] p-[3px]">
                    <span className="relative block size-16 overflow-hidden rounded-full border-2 border-store-surface bg-store-tile sm:size-[4.5rem]">
                        {imageUrl && (
                            <Image
                                src={imageUrl}
                                alt=""
                                fill
                                sizes="80px"
                                unoptimized={!canOptimizeImage(imageUrl)}
                                className="object-cover transition-transform duration-300 ease-out group-hover:scale-110"
                            />
                        )}
                    </span>
                </span>
                <span className="line-clamp-2 leading-tight">
                    {category.name}
                </span>
            </Link>
        </li>
    );
}

export default function CategoryStrip() {
    const { data: categories } = useGetCategoriesQuery();
    const groups = groupCategories(categories);
    if (groups.length === 0) return null;
    return (
        <nav aria-label="Shop by category" className="mb-6">
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:gap-3 sm:px-0">
                {groups.map((group) => (
                    <CategoryLink key={group.id} category={group} />
                ))}
            </ul>
        </nav>
    );
}
