"use client";

import Link from "next/link";
import { useGetProductsQuery } from "@/shared/api/baseApi";
import Shelf from "@/shared/ui/shelf/Shelf";
import ProductTile from "./ProductTile";

// Full-width grey band with the most popular products as white cards.
export default function PopularShelf() {
    const { data: products } = useGetProductsQuery({
        sort: "popular",
        page: 1,
        limit: 10,
    });
    if (!products || products.length === 0) return null;
    return (
        <section
            aria-labelledby="popular-heading"
            className="mx-[calc(50%-50vw)] mb-8 bg-store-tile py-6 sm:py-8"
        >
            <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                    <h2 id="popular-heading">Popular right now</h2>
                    <Link
                        className="text-sm sm:text-base"
                        href="/catalog?sort=popular"
                    >
                        See all products
                    </Link>
                </div>
                <Shelf label="Popular products" listClassName="gap-3">
                    {products.map((product, index) => (
                        <li
                            key={product.id}
                            className="w-44 shrink-0 snap-start sm:w-52"
                        >
                            <ProductTile
                                product={product}
                                variant="card"
                                imageLoading={index < 2}
                            />
                        </li>
                    ))}
                </Shelf>
            </div>
        </section>
    );
}
