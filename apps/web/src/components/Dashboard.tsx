"use client";

import type { ReactNode } from "react";
import CategoryStrip from "./CategoryStrip";
import HomeShelves from "./HomeShelves";
import PopularShelf from "./PopularShelf";
import ProductList from "./ProductList";

type DashboardProps = {
    // Store promotions, shown after the category strip.
    promotions?: ReactNode;
};

export default function Dashboard({ promotions }: DashboardProps) {
    return (
        <section aria-labelledby="dashboard-heading">
            <div className="mb-8 flex flex-col gap-3 pt-2 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
                <h1
                    id="dashboard-heading"
                    className="text-[clamp(3rem,8vw,5.5rem)] leading-none tracking-[-0.04em]"
                >
                    SelMe
                </h1>
                <p className="max-w-xs text-lg leading-snug font-semibold tracking-[-0.01em] text-store-muted sm:pb-2 sm:text-right sm:text-xl">
                    Phones, watches and earbuds from independent sellers.
                </p>
            </div>
            <CategoryStrip />
            {promotions}
            <PopularShelf />
            <HomeShelves />
            <ProductList title="All products" />
        </section>
    );
}
