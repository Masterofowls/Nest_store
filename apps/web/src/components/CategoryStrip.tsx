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

// Each category is shown with a photo of its most popular product.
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
                className="group flex w-24 flex-col items-center gap-2 text-center text-xs font-medium text-store-ink hover:text-store-ink sm:w-28"
                href={categoryHref(category.id)}
            >
                <span className="relative block size-16 overflow-hidden rounded-tile bg-store-tile sm:size-20">
                    {imageUrl && (
                        <Image
                            src={imageUrl}
                            alt=""
                            fill
                            sizes="80px"
                            unoptimized={!canOptimizeImage(imageUrl)}
                            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                    )}
                </span>
                <span className="leading-tight">{category.name}</span>
            </Link>
        </li>
    );
}

export default function CategoryStrip() {
    const { data: categories } = useGetCategoriesQuery();
    const groups = groupCategories(categories);
    if (groups.length === 0) return null;
    return (
        <nav aria-label="Shop by category" className="mb-12">
            <ul className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0">
                {groups.map((group) => (
                    <CategoryLink key={group.id} category={group} />
                ))}
            </ul>
        </nav>
    );
}
