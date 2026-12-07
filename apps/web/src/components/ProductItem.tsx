"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
    productHref,
    type ProductDetail,
} from "@/entities/product/model/product.schema";
import QuantitySelector from "@/features/cart/ui/QuantitySelector";
import { catalogHref } from "@/features/catalog/model/catalogHref";
import { attributeValueLabel } from "@/features/compare/ui/Compare";
import CompareToggle from "@/features/compare/ui/CompareToggle";
import {
    useGetCategoriesQuery,
    useGetProductImagesQuery,
    useGetProductQuery,
    useGetSellerQuery,
} from "@/shared/api/baseApi";
import AddToCart from "./AddToCart";
import Breadcrumbs, { categoryCrumbs } from "./Breadcrumbs";
import CanonicalProductAddress from "./CanonicalProductAddress";
import FavouriteButton from "./FavouriteButton";
import ProductPrice from "./ProductPrice";
import ProductReviews from "./ProductReviews";
import { canOptimizeImage } from "@/shared/lib/image-hosts";
import ImageSlider from "@/shared/ui/image-slider/ImageSlider";
import { badgeLabel, deliveryLabel, reviewCountLabel } from "./productLabels";
import RecommendationSection from "./RecommendationSection";
import RecordProductView from "./RecordProductView";
import ShareProduct from "./ShareProduct";
import { ChevronRightIcon, StarIcon, TruckIcon } from "./StoreIcons";

type ProductItemProps = {
    productId: string;
};

function SellerCard({ sellerId }: { sellerId: string }) {
    const { data: seller } = useGetSellerQuery(sellerId);
    return (
        <Link
            className="group flex min-h-11 items-center justify-between gap-3 rounded-tile border border-store-border p-4 text-store-ink no-underline transition-colors duration-150 hover:border-store-primary"
            href={`/sellers/${sellerId}`}
        >
            <span>
                <span className="block text-sm text-store-muted">Seller</span>
                <span className="block font-semibold group-hover:text-store-primary">
                    {seller?.storeName ?? "Store"}
                </span>
                <span className="block text-sm text-store-muted">
                    All products from this store
                </span>
            </span>
            <ChevronRightIcon className="size-5 shrink-0 text-store-muted group-hover:text-store-primary" />
        </Link>
    );
}

const KEY_SPEC_COUNT = 4;

function FactRow({
    label,
    value,
    href,
}: {
    label: string;
    value: string;
    href?: string;
}) {
    return (
        <div className="contents">
            <dt className="border-b border-store-border py-2 pr-3 text-store-muted">
                {label}
            </dt>
            <dd className="border-b border-store-border py-2">
                {href ? (
                    <Link
                        className="inline-flex min-h-6 items-center gap-1 font-medium"
                        href={href}
                    >
                        {value}
                        <ChevronRightIcon className="size-4" />
                    </Link>
                ) : (
                    value
                )}
            </dd>
        </div>
    );
}

// Brand, category, store and the first specifications, each linking to the
// matching catalog filter or page.
function ProductFacts({
    product,
    categoryName,
}: {
    product: ProductDetail;
    categoryName?: string;
}) {
    const { data: seller } = useGetSellerQuery(product.sellerId);
    const keySpecs = product.attributes.slice(0, KEY_SPEC_COUNT);
    return (
        <>
            <dl className="grid max-w-prose grid-cols-[minmax(0,2fr)_minmax(0,3fr)] text-sm">
                {product.brand && (
                    <FactRow
                        label="Brand"
                        value={product.brand.name}
                        href={catalogHref({ brandId: product.brand.id })}
                    />
                )}
                {categoryName && (
                    <FactRow
                        label="Category"
                        value={categoryName}
                        href={catalogHref({ categoryId: product.categoryId })}
                    />
                )}
                <FactRow
                    label="Store"
                    value={seller?.storeName ?? "Store"}
                    href={`/sellers/${product.sellerId}`}
                />
                {keySpecs.map((attribute) => (
                    <FactRow
                        key={attribute.slug}
                        label={attribute.name}
                        value={attributeValueLabel(attribute)}
                    />
                ))}
            </dl>
            {product.attributes.length > 0 && (
                <a
                    className="mt-2 inline-flex min-h-11 items-center text-sm font-medium"
                    href="#specs-heading"
                >
                    {product.attributes.length > KEY_SPEC_COUNT
                        ? `All ${product.attributes.length} specifications`
                        : "Specifications"}
                </a>
            )}
        </>
    );
}

function VariantPicker({ product }: { product: ProductDetail }) {
    if (product.variants.length < 2) return null;
    const current = product.variants.find(
        (variant) => variant.id === product.id,
    );
    return (
        <div className="mb-6">
            <p className="mb-2 text-sm">
                <span className="text-store-muted">Variant: </span>
                <span className="font-semibold">
                    {current?.color ?? product.name}
                </span>
            </p>
            <ul className="flex flex-wrap gap-2" aria-label="Variants">
                {product.variants.map((variant) => {
                    const isCurrent = variant.id === product.id;
                    const label = variant.color ?? variant.name;
                    return (
                        <li key={variant.id}>
                            <Link
                                className={`inline-flex min-h-11 items-center rounded-control border-2 px-4 text-sm font-medium ${isCurrent ? "border-store-primary bg-store-primary-soft text-store-primary" : "border-store-border text-store-ink hover:border-store-primary hover:text-store-primary"} ${variant.stockQuantity === 0 ? "line-through" : ""}`}
                                href={productHref(variant)}
                                aria-current={isCurrent ? "page" : undefined}
                                aria-label={
                                    variant.stockQuantity === 0
                                        ? `${label}, out of stock`
                                        : undefined
                                }
                            >
                                {label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

function Specifications({ product }: { product: ProductDetail }) {
    if (product.attributes.length === 0) return null;
    return (
        <section aria-labelledby="specs-heading" className="scroll-mt-40">
            <h2 id="specs-heading" className="mb-2 scroll-mt-40">
                Specifications
            </h2>
            <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] text-sm">
                {product.attributes.map((attribute) => {
                    const href = catalogHref({
                        categoryId: product.categoryId,
                        attribute: {
                            slug: attribute.slug,
                            value: attribute.value,
                        },
                    });
                    return (
                        <FactRow
                            key={attribute.slug}
                            label={attribute.name}
                            value={attributeValueLabel(attribute)}
                            href={href === "/catalog" ? undefined : href}
                        />
                    );
                })}
            </dl>
            <p className="mt-2 text-sm text-store-muted">
                Select a value to see other products with it.
            </p>
        </section>
    );
}

function Description({ text }: { text: string | null }) {
    const paragraphs = (text ?? "")
        .split(/\n+/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
    return (
        <section aria-labelledby="description-heading">
            <h2 id="description-heading" className="mb-2">
                Description
            </h2>
            {paragraphs.length > 0 ? (
                paragraphs.map((paragraph) => (
                    <p className="mb-3 max-w-prose" key={paragraph}>
                        {paragraph}
                    </p>
                ))
            ) : (
                <p className="text-store-muted">No description provided.</p>
            )}
        </section>
    );
}

export default function ProductItem({ productId }: ProductItemProps) {
    const {
        currentData: product,
        isLoading: isLoadingProduct,
        isError: isProductError,
        refetch: refetchProduct,
    } = useGetProductQuery(productId);
    const {
        data: images,
        isLoading: isLoadingImages,
        isError: isImageError,
        refetch: refetchImages,
        // The address may hold a slug, so images wait for the product's id.
    } = useGetProductImagesQuery(product?.id ?? "", { skip: !product });
    const { data: categories } = useGetCategoriesQuery();
    const [selectedImage, setSelectedImage] = useState({
        productId,
        index: 0,
    });
    const imageIndex =
        selectedImage.productId === productId ? selectedImage.index : 0;
    const [selection, setSelection] = useState({ productId, quantity: 1 });
    const quantity = selection.productId === productId ? selection.quantity : 1;
    function setQuantity(nextQuantity: number) {
        setSelection({ productId, quantity: nextQuantity });
    }

    return (
        <section>
            <Breadcrumbs
                crumbs={categoryCrumbs(categories, product?.categoryId)}
                current={product?.name}
            />
            {isLoadingProduct && !product && <output>Loading product…</output>}
            {isProductError && (
                <p role="alert">
                    Couldn't load this product.{" "}
                    <button type="button" onClick={() => void refetchProduct()}>
                        Retry
                    </button>
                </p>
            )}
            {product && (
                <article>
                    {product.brand && (
                        <Link
                            className="mb-1 inline-flex min-h-6 items-center text-sm font-semibold text-store-muted hover:text-store-primary"
                            href={catalogHref({ brandId: product.brand.id })}
                        >
                            {product.brand.name}
                        </Link>
                    )}
                    <h1 className="mb-2">{product.name}</h1>
                    <div className="mb-6 flex flex-wrap items-center gap-3 text-sm text-store-muted">
                        {product.averageRating != null &&
                        product.ratingCount ? (
                            <a
                                className="flex items-center gap-1"
                                href="#reviews"
                            >
                                <StarIcon className="size-4 text-store-rating" />
                                <span className="font-semibold text-store-ink">
                                    {product.averageRating.toFixed(1)}
                                </span>
                                {reviewCountLabel(product.ratingCount)}
                            </a>
                        ) : null}
                        {badgeLabel(product.badge) && (
                            <span className="text-sm font-semibold text-store-tag">
                                {badgeLabel(product.badge)}
                            </span>
                        )}
                    </div>
                    <RecordProductView productId={product.id} />
                    <CanonicalProductAddress
                        reference={productId}
                        slug={product.slug}
                    />

                    <div className="grid gap-8 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)_20rem]">
                        <div className="lg:col-start-1 lg:row-start-1">
                            <div className="flex flex-col-reverse gap-3 sm:flex-row">
                                {images && images.length > 1 && (
                                    <ul
                                        className="flex gap-2 overflow-x-auto sm:flex-col"
                                        aria-label="Product photos"
                                    >
                                        {images.map((image, index) => (
                                            <li key={image.id}>
                                                <button
                                                    className={`relative size-16 overflow-hidden rounded-tile p-0 transition-shadow duration-150 ${index === imageIndex ? "ring-2 ring-store-primary" : ""}`}
                                                    type="button"
                                                    aria-pressed={
                                                        index === imageIndex
                                                    }
                                                    aria-label={`Show photo ${index + 1} of ${images.length}`}
                                                    onClick={() =>
                                                        setSelectedImage({
                                                            productId,
                                                            index,
                                                        })
                                                    }
                                                >
                                                    <Image
                                                        src={image.url}
                                                        alt=""
                                                        fill
                                                        sizes="64px"
                                                        unoptimized={
                                                            !canOptimizeImage(
                                                                image.url,
                                                            )
                                                        }
                                                        className="object-cover"
                                                    />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <div className="relative w-full overflow-hidden rounded-panel sm:flex-1 bg-store-tile max-lg:h-[min(calc(100vw-2rem),60dvh)] lg:aspect-square">
                                    {images && images.length > 0 ? (
                                        <ImageSlider
                                            variant="gallery"
                                            images={images.map(
                                                (image, index) => ({
                                                    url: image.url,
                                                    alt:
                                                        index === 0
                                                            ? `Image of ${product.name}`
                                                            : `${product.name}, photo ${index + 1}`,
                                                }),
                                            )}
                                            label={`Photos of ${product.name}`}
                                            sizes="(max-width: 1024px) 100vw, 480px"
                                            eager
                                            priority
                                            index={imageIndex}
                                            onIndexChange={(index) =>
                                                setSelectedImage({
                                                    productId,
                                                    index,
                                                })
                                            }
                                        />
                                    ) : isLoadingImages ? (
                                        <output className="flex h-full items-center justify-center">
                                            Loading product image…
                                        </output>
                                    ) : isImageError ? (
                                        <p
                                            className="flex h-full flex-col items-center justify-center gap-2"
                                            role="alert"
                                        >
                                            Couldn't load product images.
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void refetchImages()
                                                }
                                            >
                                                Retry
                                            </button>
                                        </p>
                                    ) : (
                                        <p className="flex h-full items-center justify-center text-store-muted">
                                            No product image available.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <aside
                            aria-label="Buy"
                            className="flex flex-col gap-4 self-start lg:sticky lg:top-40 lg:col-start-3 lg:row-start-1"
                        >
                            <div className="flex flex-col gap-3 rounded-panel border border-store-border bg-store-surface p-5">
                                <ProductPrice
                                    price={product.price}
                                    discountPercent={product.discountPercent}
                                    size="large"
                                />
                                {product.stockQuantity > 0 &&
                                    deliveryLabel(product.deliveryDays) && (
                                        <p className="flex items-center gap-2 text-sm font-medium text-store-primary">
                                            <TruckIcon className="size-5" />
                                            {deliveryLabel(
                                                product.deliveryDays,
                                            )}
                                        </p>
                                    )}
                                <p className="text-sm text-store-muted">
                                    {product.stockQuantity > 0
                                        ? `${product.stockQuantity} in stock`
                                        : "Out of stock"}
                                </p>
                                {product.stockQuantity > 0 && (
                                    <>
                                        <QuantitySelector
                                            key={product.id}
                                            unitPrice={Number(product.price)}
                                            maxQuantity={Math.min(
                                                product.stockQuantity,
                                                999,
                                            )}
                                            quantity={quantity}
                                            onQuantityChange={setQuantity}
                                        />
                                        <AddToCart
                                            productId={product.id}
                                            quantity={quantity}
                                        />
                                    </>
                                )}
                                <FavouriteButton productId={product.id} />
                                <CompareToggle
                                    productId={product.id}
                                    productName={product.name}
                                />
                            </div>
                            <SellerCard sellerId={product.sellerId} />
                        </aside>

                        <section
                            className="lg:col-start-2 lg:row-start-1"
                            aria-labelledby="about-heading"
                        >
                            <VariantPicker product={product} />
                            <h2 id="about-heading" className="mb-2">
                                About this product
                            </h2>
                            <ProductFacts
                                product={product}
                                categoryName={
                                    categories?.find(
                                        (category) =>
                                            category.id === product.categoryId,
                                    )?.name
                                }
                            />
                            <div className="mt-6">
                                <ShareProduct
                                    productId={product.id}
                                    slug={product.slug}
                                    name={product.name}
                                />
                            </div>
                        </section>
                    </div>

                    <div className="mt-10 grid gap-10 border-t border-store-border pt-8 lg:grid-cols-2">
                        <Description text={product.description} />
                        <Specifications product={product} />
                    </div>

                    <ProductReviews
                        productId={product.id}
                        productName={product.name}
                        averageRating={product.averageRating}
                        ratingCount={product.ratingCount}
                    />

                    <RecommendationSection productId={product.id} />
                </article>
            )}
        </section>
    );
}
