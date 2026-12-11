"use client";

import { useId, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
    useDeleteRatingMutation,
    useGetMyRatingsQuery,
} from "@/shared/api/baseApi";
import { StarIcon } from "./StoreIcons";

type ScoreFilter = "all" | 5 | 4 | 3 | 2 | 1;

const dateFormat = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
});

export default function MyRatings() {
    const headingId = useId();
    const filterId = useId();
    const ratingsQuery = useGetMyRatingsQuery();
    const [deleteRating, deleteState] = useDeleteRatingMutation();
    const [filter, setFilter] = useState<ScoreFilter>("all");
    const ratings = useMemo(
        () =>
            (ratingsQuery.data ?? []).filter(
                (rating) => filter === "all" || rating.score === filter,
            ),
        [ratingsQuery.data, filter],
    );
    const total = ratingsQuery.data?.length ?? 0;
    const average = total
        ? (ratingsQuery.data ?? []).reduce((sum, r) => sum + r.score, 0) / total
        : 0;

    return (
        <section aria-labelledby={headingId} className="grid gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h2 id={headingId}>My reviews</h2>
                    {total > 0 && (
                        <p className="m-0 text-store-muted">
                            {total} {total === 1 ? "review" : "reviews"},
                            average {average.toFixed(1)} of 5
                        </p>
                    )}
                </div>
                {total > 0 && (
                    <div className="grid gap-1">
                        <label htmlFor={filterId} className="text-sm">
                            Show
                        </label>
                        <select
                            id={filterId}
                            value={String(filter)}
                            onChange={(event) =>
                                setFilter(
                                    event.target.value === "all"
                                        ? "all"
                                        : (Number(
                                              event.target.value,
                                          ) as ScoreFilter),
                                )
                            }
                        >
                            <option value="all">All scores</option>
                            {[5, 4, 3, 2, 1].map((score) => (
                                <option key={score} value={score}>
                                    {score} {score === 1 ? "star" : "stars"}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>
            {ratingsQuery.isLoading && <output>Loading reviews…</output>}
            {ratingsQuery.isError && (
                <p role="alert">
                    Couldn't load your reviews.{" "}
                    <button
                        type="button"
                        onClick={() => void ratingsQuery.refetch()}
                    >
                        Retry
                    </button>
                </p>
            )}
            {ratingsQuery.isSuccess && total === 0 && (
                <p>
                    You haven't reviewed anything yet. Rate a product from its
                    page after you buy it.{" "}
                    <Link href="/orders">Go to my orders</Link>
                </p>
            )}
            {deleteState.isError && (
                <p role="alert">Couldn't delete this review. Try again.</p>
            )}
            {total > 0 && ratings.length === 0 && (
                <p>No reviews with this score.</p>
            )}
            <ul className="grid gap-3">
                {ratings.map((rating) => (
                    <li
                        key={rating.id}
                        className="grid gap-2 rounded-tile bg-store-tile p-4"
                    >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            {rating.productId ? (
                                <Link
                                    href={`/products/${rating.productId}`}
                                    className="font-semibold"
                                >
                                    {rating.productName}
                                </Link>
                            ) : (
                                <span className="font-semibold">
                                    {rating.productName}
                                </span>
                            )}
                            <time
                                dateTime={rating.createdAt}
                                className="text-sm text-store-muted"
                            >
                                {dateFormat.format(new Date(rating.createdAt))}
                            </time>
                        </div>
                        <p
                            className="m-0 flex items-center gap-0.5"
                            aria-label={`${rating.score} out of 5 stars`}
                        >
                            {[1, 2, 3, 4, 5].map((star) => (
                                <StarIcon
                                    key={star}
                                    width={18}
                                    height={18}
                                    className={
                                        star <= rating.score
                                            ? "fill-store-rating text-store-rating"
                                            : "text-store-border"
                                    }
                                />
                            ))}
                        </p>
                        {rating.comment && (
                            <p className="m-0 whitespace-pre-line">
                                {rating.comment}
                            </p>
                        )}
                        {rating.images.length > 0 && (
                            <ul className="flex flex-wrap gap-2">
                                {rating.images.map((image) => (
                                    <li key={image.id}>
                                        <Image
                                            src={image.url}
                                            alt={`Photo from your review of ${rating.productName}`}
                                            width={72}
                                            height={72}
                                            className="size-18 rounded-field object-cover"
                                            loading="lazy"
                                            unoptimized
                                        />
                                    </li>
                                ))}
                            </ul>
                        )}
                        <button
                            type="button"
                            className="justify-self-start"
                            disabled={deleteState.isLoading}
                            aria-label={`Delete review of ${rating.productName}`}
                            onClick={() => void deleteRating(rating.id)}
                        >
                            Delete review
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
