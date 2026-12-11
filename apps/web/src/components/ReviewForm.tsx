"use client";

import Link from "next/link";
import { type FormEvent, useId, useState } from "react";
import {
    useCreateRatingMutation,
    useGetCurrentUserQuery,
    useRefreshReviewsMutation,
    useUploadReviewImageMutation,
} from "@/shared/api/baseApi";
import { getErrorStatus } from "@/shared/api/response";

const maximumPhotos = 5;
const maximumPhotoBytes = 5 * 1024 * 1024;
const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];

type ReviewFormProps = {
    productId: string;
    productName: string;
};

export default function ReviewForm({
    productId,
    productName,
}: ReviewFormProps) {
    const formId = useId();
    const { data: user } = useGetCurrentUserQuery();
    const [createRating, createState] = useCreateRatingMutation();
    const [uploadImage, uploadState] = useUploadReviewImageMutation();
    const [refreshReviews] = useRefreshReviewsMutation();
    const [isOpen, setIsOpen] = useState(false);
    const [score, setScore] = useState(0);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("");

    if (!user)
        return (
            <p className="text-sm">
                <Link href="/login">Sign in</Link> to review this product.
            </p>
        );

    if (!isOpen)
        return (
            <div className="flex flex-wrap items-center gap-3">
                <button
                    className="bg-store-primary text-white hover:bg-store-primary-hover"
                    type="button"
                    onClick={() => {
                        setIsOpen(true);
                        setStatus("");
                    }}
                >
                    Write a review
                </button>
                <output className="text-sm text-store-success">{status}</output>
            </div>
        );

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const comment = String(data.get("comment") ?? "").trim();
        const photos = data
            .getAll("photos")
            .filter((value): value is File => value instanceof File)
            .filter((file) => file.size > 0);
        if (score < 1) {
            setError("Choose a score from 1 to 5 stars.");
            return;
        }
        if (comment.length > 2000) {
            setError("Keep the review under 2,000 characters.");
            return;
        }
        if (photos.length > maximumPhotos) {
            setError(`Attach at most ${maximumPhotos} photos.`);
            return;
        }
        if (
            photos.some(
                (photo) =>
                    photo.size > maximumPhotoBytes ||
                    !acceptedTypes.includes(photo.type),
            )
        ) {
            setError("Photos must be JPEG, PNG or WebP files up to 5 MB.");
            return;
        }
        setError("");
        let ratingId: string;
        try {
            const rating = await createRating({
                productId,
                score,
                comment: comment || null,
            }).unwrap();
            ratingId = rating.id;
        } catch (createError) {
            setError(
                getErrorStatus(createError) === 409
                    ? "You have already reviewed this product."
                    : "Couldn't post your review. Try again.",
            );
            return;
        }
        // The review is saved even if a photo fails, so report photos apart.
        let failedPhotos = 0;
        for (const file of photos) {
            try {
                await uploadImage({ ratingId, productId, file }).unwrap();
            } catch {
                failedPhotos++;
            }
        }
        await refreshReviews(productId);
        form.reset();
        setScore(0);
        setIsOpen(false);
        setStatus(
            failedPhotos > 0
                ? `Review posted, but ${failedPhotos === 1 ? "1 photo" : `${failedPhotos} photos`} couldn't be uploaded.`
                : "Review posted.",
        );
    }

    const isSaving = createState.isLoading || uploadState.isLoading;
    return (
        <>
            <form
                className="flex flex-col gap-3 rounded-panel bg-store-tile p-4"
                onSubmit={(event) => void handleSubmit(event)}
                noValidate
            >
                <fieldset>
                    <legend className="mb-1 font-medium">
                        Your score for {productName}
                    </legend>
                    <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((value) => (
                            <label
                                key={value}
                                className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-field border-2 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-store-primary ${value <= score ? "border-store-rating bg-store-surface text-store-ink" : "border-store-border bg-store-surface text-store-muted"}`}
                            >
                                <input
                                    className="sr-only"
                                    type="radio"
                                    name="score"
                                    value={value}
                                    checked={score === value}
                                    onChange={() => setScore(value)}
                                />
                                {value}
                                <span className="sr-only">
                                    {value === 1 ? " star" : " stars"}
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                <label className="font-medium" htmlFor={`${formId}-comment`}>
                    Review (optional)
                </label>
                <textarea
                    id={`${formId}-comment`}
                    name="comment"
                    rows={3}
                    maxLength={2000}
                />
                <label className="font-medium" htmlFor={`${formId}-photos`}>
                    Photos (optional, up to {maximumPhotos})
                </label>
                <input
                    id={`${formId}-photos`}
                    name="photos"
                    type="file"
                    accept={acceptedTypes.join(",")}
                    multiple
                />
                {error && (
                    <p className="text-sm text-store-danger" role="alert">
                        {error}
                    </p>
                )}
                <div className="flex gap-2">
                    <button
                        className="bg-store-primary text-white hover:bg-store-primary-hover"
                        type="submit"
                        disabled={isSaving}
                    >
                        {isSaving ? "Posting…" : "Post review"}
                    </button>
                    <button type="button" onClick={() => setIsOpen(false)}>
                        Cancel
                    </button>
                </div>
            </form>
            <output className="text-sm text-store-success">{status}</output>
        </>
    );
}
