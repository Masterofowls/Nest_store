"use client";

import { useGetBoughtTogetherQuery } from "@/shared/api/baseApi";
import ProductTile from "./ProductTile";

type BoughtTogetherProps = {
    productId: string;
};

// Products that appear in the same orders as this one. Hidden until there is
// order history to draw on, so a new product shows nothing rather than a gap.
export default function BoughtTogether({ productId }: BoughtTogetherProps) {
    const {
        data: products,
        isError,
        refetch,
    } = useGetBoughtTogetherQuery(productId);

    if (isError)
        return (
            <p role="alert" className="mt-10">
                Couldn't load products bought together.{" "}
                <button type="button" onClick={() => void refetch()}>
                    Retry
                </button>
            </p>
        );
    if (!products || products.length === 0) return null;

    return (
        <section aria-labelledby="bought-together-heading" className="mt-10">
            <h2 id="bought-together-heading" className="mb-4">
                Bought together with this
            </h2>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
                {products.slice(0, 4).map((product) => (
                    <li className="min-w-0" key={product.id}>
                        <ProductTile product={product} />
                    </li>
                ))}
            </ul>
        </section>
    );
}
