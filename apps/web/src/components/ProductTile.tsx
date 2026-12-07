"use client";

import Link from "next/link";
import {
    productHref,
    type Product,
} from "@/entities/product/model/product.schema";
import {
    useGetProductImagesQuery,
    useGetProductRatingsQuery,
} from "@/shared/api/baseApi";
import TileCartControl from "@/features/cart/ui/TileCartControl";
import ImageSlider from "@/shared/ui/image-slider/ImageSlider";
import ProductPrice from "./ProductPrice";
import { badgeLabel, deliveryLabel, reviewCountLabel } from "./productLabels";
import { StarIcon } from "./StoreIcons";
import TileFavouriteToggle from "./TileFavouriteToggle";

// At or below this many units the tile says how few are left.
const LOW_STOCK_LIMIT = 10;

type ProductTileProps = {
    product: Product;
    imageLoading?: boolean;
    imagePriority?: boolean;
    // "card" is the large, centred card used on home page shelves.
    variant?: "grid" | "card";
};

export default function ProductTile({
    product,
    imageLoading = false,
    imagePriority = false,
    variant = "grid",
}: ProductTileProps) {
    const isCard = variant === "card";
    const {
        data: images,
        isLoading: isLoadingImages,
        isError: isImageError,
        refetch: refetchImages,
    } = useGetProductImagesQuery(product.id, {
        skip: product.imageUrls !== undefined || product.imageUrl !== undefined,
    });
    const {
        data: ratings,
        isLoading: isLoadingRatings,
        isError: isRatingError,
        refetch: refetchRatings,
    } = useGetProductRatingsQuery(product.id, {
        skip: product.ratingCount !== undefined,
    });
    const imageUrls =
        product.imageUrls ??
        (product.imageUrl ? [product.imageUrl] : images?.map((i) => i.url)) ??
        [];
    const isLowStock =
        product.stockQuantity > 0 && product.stockQuantity <= LOW_STOCK_LIMIT;
    // Without server stats (e.g. recommendations), fall back to the newest
    // review score; the ratings endpoint returns only the latest few.
    const latestRating = ratings?.[0];
    const badge = badgeLabel(product.badge);
    const delivery =
        product.stockQuantity > 0 ? deliveryLabel(product.deliveryDays) : null;

    return (
        <article
            className={`group relative flex h-full flex-col gap-3 ${isCard ? "rounded-panel bg-store-surface p-5 text-center transition-shadow duration-300 hover:shadow-card sm:p-6" : ""}`}
        >
            <div className="relative aspect-square overflow-hidden rounded-tile bg-store-tile">
                {imageUrls.length > 0 ? (
                    // Sits above the card-wide title link so swipes and arrow
                    // clicks reach the slider; each slide links to the product.
                    <div className="relative z-[1] h-full">
                        <ImageSlider
                            images={imageUrls.map((url, index) => ({
                                url,
                                alt:
                                    index === 0
                                        ? `Image of ${product.name}`
                                        : `${product.name}, photo ${index + 1}`,
                            }))}
                            label={`Photos of ${product.name}`}
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 240px"
                            href={productHref(product)}
                            eager={imageLoading}
                            priority={imagePriority}
                        />
                    </div>
                ) : isLoadingImages ? (
                    <output className="flex h-full items-center justify-center p-3 text-sm text-store-muted">
                        Loading product image...
                    </output>
                ) : isImageError ? (
                    <p
                        className="relative z-10 flex h-full flex-col items-center justify-center gap-2 p-3 text-center text-sm"
                        role="alert"
                    >
                        Couldn't load product images.
                        <button
                            type="button"
                            onClick={() => void refetchImages()}
                        >
                            Retry
                        </button>
                    </p>
                ) : (
                    <p className="flex h-full items-center justify-center p-3 text-center text-xs text-store-muted">
                        No product image available.
                    </p>
                )}
                <TileFavouriteToggle
                    productId={product.id}
                    productName={product.name}
                />
            </div>

            <div className="flex flex-col gap-1">
                {badge && (
                    <p className="text-xs font-semibold text-store-tag">
                        {badge}
                    </p>
                )}
                {product.brand && (
                    <p className="text-xs text-store-muted">
                        {product.brand.name}
                    </p>
                )}
                <h3
                    className={`line-clamp-2 leading-snug font-semibold tracking-[-0.01em] ${isCard ? "text-xl" : "text-[0.9375rem]"}`}
                >
                    <Link
                        className={`text-store-ink after:absolute after:inset-0 hover:text-store-ink ${isCard ? "after:rounded-panel" : "after:rounded-tile"}`}
                        href={productHref(product)}
                    >
                        {product.name}
                    </Link>
                </h3>
            </div>

            <div className={isCard ? "flex justify-center" : ""}>
                <ProductPrice
                    price={product.price}
                    discountPercent={product.discountPercent}
                />
            </div>

            <div
                className={`mt-auto flex flex-col gap-0.5 text-xs text-store-muted ${isCard ? "items-center" : ""}`}
            >
                {product.ratingCount !== undefined ? (
                    product.averageRating != null && product.ratingCount > 0 ? (
                        <p className="flex items-center gap-1">
                            <StarIcon className="size-3.5 text-store-rating" />
                            <span className="font-semibold text-store-ink">
                                {product.averageRating.toFixed(1)}
                            </span>
                            <span>{reviewCountLabel(product.ratingCount)}</span>
                        </p>
                    ) : (
                        <p>No reviews yet.</p>
                    )
                ) : isLoadingRatings ? (
                    <output>Loading reviews...</output>
                ) : isRatingError ? (
                    <p className="relative z-10" role="alert">
                        Couldn't load reviews.{" "}
                        <button
                            className="min-h-11 bg-transparent px-1 text-xs text-store-primary"
                            type="button"
                            onClick={() => void refetchRatings()}
                        >
                            Retry
                        </button>
                    </p>
                ) : latestRating ? (
                    <p className="flex items-center gap-1">
                        <StarIcon className="size-3.5 text-store-rating" />
                        <span className="font-semibold text-store-ink">
                            {latestRating.score}
                        </span>
                        <span>latest review</span>
                    </p>
                ) : (
                    <p>No reviews yet.</p>
                )}
                {delivery && <p className="text-store-ink">{delivery}</p>}
                {isLowStock && (
                    <p className="font-medium text-store-sale">
                        Only {product.stockQuantity} left
                    </p>
                )}
                {product.stockQuantity === 0 && <p>Out of stock</p>}
            </div>

            <TileCartControl
                productId={product.id}
                productName={product.name}
                stockQuantity={product.stockQuantity}
            />
        </article>
    );
}
