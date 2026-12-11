"use client";

import Image from "next/image";
import { type RefObject, useRef, useState } from "react";
import {
    useGetProductReviewsQuery,
    useGetReviewImagesQuery,
} from "@/shared/api/baseApi";
import { canOptimizeImage } from "@/shared/lib/image-hosts";
import { reviewCountLabel } from "./productLabels";
import ReviewForm from "./ReviewForm";
import {
    ChevronLeftIcon,
    ChevronRightIcon,
    CloseIcon,
    StarIcon,
} from "./StoreIcons";

type Photo = { id: string; url: string };

function PhotoButton({
    photo,
    label,
    size,
    onOpen,
}: {
    photo: Photo;
    label: string;
    size: "small" | "large";
    onOpen: () => void;
}) {
    return (
        <button
            className={`relative overflow-hidden rounded-field bg-store-tile p-0 ${size === "large" ? "size-20 sm:size-24" : "size-16"}`}
            type="button"
            aria-label={label}
            onClick={onOpen}
        >
            <Image
                src={photo.url}
                alt=""
                fill
                sizes={size === "large" ? "96px" : "64px"}
                unoptimized={!canOptimizeImage(photo.url)}
                className="object-cover"
            />
        </button>
    );
}

// A modal viewer: the native dialog traps focus and closes on Escape.
function PhotoViewer({
    photos,
    index,
    dialogRef,
    onIndexChange,
}: {
    photos: Photo[];
    index: number;
    dialogRef: RefObject<HTMLDialogElement | null>;
    onIndexChange: (index: number) => void;
}) {
    const photo = photos[index];
    return (
        <dialog
            ref={dialogRef}
            aria-label="Buyer photos"
            className="m-auto w-[min(56rem,calc(100vw-2rem))] rounded-panel bg-store-surface p-4 backdrop:bg-store-ink/70"
        >
            <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-store-muted">
                    Photo {index + 1} of {photos.length}
                </p>
                <button
                    className="size-11 p-0"
                    type="button"
                    aria-label="Close photos"
                    onClick={() => dialogRef.current?.close()}
                >
                    <CloseIcon className="size-5" />
                </button>
            </div>
            {photo && (
                <div className="relative aspect-square max-h-[70dvh] w-full overflow-hidden rounded-tile bg-store-tile sm:aspect-[4/3]">
                    <Image
                        src={photo.url}
                        alt={`Buyer photo ${index + 1}`}
                        fill
                        sizes="(max-width: 896px) 100vw, 896px"
                        unoptimized={!canOptimizeImage(photo.url)}
                        className="object-contain"
                    />
                </div>
            )}
            {photos.length > 1 && (
                <div className="mt-3 flex justify-center gap-2">
                    <button
                        className="size-11 p-0"
                        type="button"
                        aria-label="Previous photo"
                        onClick={() =>
                            onIndexChange(
                                (index - 1 + photos.length) % photos.length,
                            )
                        }
                    >
                        <ChevronLeftIcon className="size-5" />
                    </button>
                    <button
                        className="size-11 p-0"
                        type="button"
                        aria-label="Next photo"
                        onClick={() =>
                            onIndexChange((index + 1) % photos.length)
                        }
                    >
                        <ChevronRightIcon className="size-5" />
                    </button>
                </div>
            )}
        </dialog>
    );
}

type ProductReviewsProps = {
    productId: string;
    productName: string;
    averageRating?: number | null;
    ratingCount?: number;
};

const scores = [5, 4, 3, 2, 1] as const;

export default function ProductReviews({
    productId,
    productName,
    averageRating,
    ratingCount,
}: ProductReviewsProps) {
    const {
        data: reviews,
        isLoading,
        isError,
        refetch,
    } = useGetProductReviewsQuery(productId);
    const { data: gallery = [] } = useGetReviewImagesQuery(productId);
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [viewer, setViewer] = useState<{ photos: Photo[]; index: number }>({
        photos: [],
        index: 0,
    });

    function openViewer(photos: Photo[], index: number) {
        setViewer({ photos, index });
        dialogRef.current?.showModal();
    }
    const loaded = reviews?.length ?? 0;
    const total = ratingCount ?? loaded;
    const average =
        averageRating ??
        (loaded > 0 && reviews
            ? reviews.reduce((sum, review) => sum + review.score, 0) / loaded
            : null);

    return (
        <section
            id="reviews"
            className="mt-10 scroll-mt-28"
            aria-label={`Reviews for ${productName}`}
        >
            <h2 className="mb-4">Reviews</h2>
            <div className="mb-6">
                <ReviewForm productId={productId} productName={productName} />
            </div>
            {gallery.length > 0 && (
                <section aria-label="Buyer photos" className="mb-6">
                    <h3 className="mb-2 text-base">
                        Buyer photos
                        <span className="ml-2 font-normal text-store-muted">
                            {gallery.length}
                        </span>
                    </h3>
                    <ul className="flex gap-2 overflow-x-auto pb-1">
                        {gallery.map((photo, index) => (
                            <li key={photo.id} className="shrink-0">
                                <PhotoButton
                                    photo={photo}
                                    size="large"
                                    label={`Open buyer photo ${index + 1} of ${gallery.length}`}
                                    onOpen={() => openViewer(gallery, index)}
                                />
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {isLoading ? (
                <output>Loading reviews…</output>
            ) : isError ? (
                <p role="alert">
                    Couldn't load reviews.{" "}
                    <button type="button" onClick={() => void refetch()}>
                        Retry
                    </button>
                </p>
            ) : !reviews || reviews.length === 0 ? (
                <p>No reviews yet.</p>
            ) : (
                <div className="grid gap-8 md:grid-cols-[18rem_1fr]">
                    <div>
                        {average !== null && (
                            <p className="flex items-center gap-2 text-3xl font-bold">
                                <StarIcon className="size-7 text-store-rating" />
                                {average.toFixed(1)}
                                <span className="text-base font-normal text-store-muted">
                                    out of 5
                                </span>
                            </p>
                        )}
                        <p className="mt-1 text-sm text-store-muted">
                            {reviewCountLabel(total)}
                        </p>
                        <ul className="mt-4 flex flex-col gap-1.5 text-sm">
                            {scores.map((score) => {
                                const count = reviews.filter(
                                    (review) => review.score === score,
                                ).length;
                                return (
                                    <li
                                        key={score}
                                        className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-2"
                                    >
                                        <span>
                                            {score === 1
                                                ? "1 star"
                                                : `${score} stars`}
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className="h-2 overflow-hidden rounded-full bg-store-tile"
                                        >
                                            <span
                                                className="block h-full rounded-full bg-store-rating"
                                                style={{
                                                    width: `${(count / loaded) * 100}%`,
                                                }}
                                            />
                                        </span>
                                        <span className="text-right text-store-muted">
                                            {count}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                        {total > loaded && (
                            <p className="mt-2 text-xs text-store-muted">
                                Breakdown of the latest {loaded} reviews.
                            </p>
                        )}
                    </div>
                    <ul className="flex flex-col divide-y divide-store-border">
                        {reviews.map((review) => (
                            <li key={review.id} className="py-4 first:pt-0">
                                <p className="flex items-center gap-1 font-semibold">
                                    <StarIcon className="size-4 text-store-rating" />
                                    Score: {review.score} out of 5
                                </p>
                                {review.comment !== null && (
                                    <p className="mt-1">{review.comment}</p>
                                )}
                                {review.images.length > 0 && (
                                    <ul
                                        className="mt-2 flex flex-wrap gap-2"
                                        aria-label="Photos in this review"
                                    >
                                        {review.images.map((photo, index) => (
                                            <li key={photo.id}>
                                                <PhotoButton
                                                    photo={photo}
                                                    size="small"
                                                    label={`Open photo ${index + 1} of ${review.images.length} from this review`}
                                                    onOpen={() =>
                                                        openViewer(
                                                            review.images,
                                                            index,
                                                        )
                                                    }
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <PhotoViewer
                photos={viewer.photos}
                index={viewer.index}
                dialogRef={dialogRef}
                onIndexChange={(index) =>
                    setViewer((current) => ({ ...current, index }))
                }
            />
        </section>
    );
}
