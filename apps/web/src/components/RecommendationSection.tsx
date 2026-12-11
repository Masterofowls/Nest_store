"use client";

import { useGetProductRecommendationsQuery } from "@/shared/api/baseApi";
import ProductTile from "./ProductTile";

type RecommendationSectionProps = {
    productId: string;
};

export default function RecommendationSection({
    productId,
}: RecommendationSectionProps) {
    const {
        data: recommendations,
        isLoading,
        isError,
        refetch,
    } = useGetProductRecommendationsQuery(productId);

    return (
        <section aria-labelledby="recommendations-heading" className="mt-10">
            <h2 id="recommendations-heading">Customers also viewed</h2>
            {isLoading ? (
                <output>Loading recommendations…</output>
            ) : isError ? (
                <p role="alert">
                    Couldn't load recommendations.{" "}
                    <button type="button" onClick={() => void refetch()}>
                        Retry
                    </button>
                </p>
            ) : recommendations && recommendations.length > 0 ? (
                <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                    {recommendations.map((product) => (
                        <li className="min-w-0" key={product.id}>
                            <ProductTile product={product} />
                        </li>
                    ))}
                </ul>
            ) : (
                <p>No recommendations yet.</p>
            )}
        </section>
    );
}
