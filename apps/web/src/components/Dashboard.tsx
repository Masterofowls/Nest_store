"use client";

import type { ReactNode } from "react";
import CategoryStrip from "./CategoryStrip";
import HomeShelves from "./HomeShelves";
import PopularShelf from "./PopularShelf";
import ProductList from "./ProductList";
import PromoTiles from "./PromoTiles";

type DashboardProps = {
    // Store promotions, shown first as a carousel.
    promotions?: ReactNode;
};

export default function Dashboard({ promotions }: DashboardProps) {
    return (
        <section aria-labelledby="dashboard-heading">
            <h1 id="dashboard-heading" className="sr-only">
                SelMe marketplace
            </h1>
            {promotions}
            <CategoryStrip />
            <PromoTiles />
            <PopularShelf />
            <HomeShelves />
            <ProductList title="Recommended for you" />
        </section>
    );
}
