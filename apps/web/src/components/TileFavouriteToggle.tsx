"use client";

import Link from "next/link";
import {
    useAddFavouriteMutation,
    useGetCurrentUserQuery,
    useGetFavouritesQuery,
    useRemoveFavouriteMutation,
} from "@/shared/api/baseApi";
import { HeartIcon } from "./StoreIcons";

type TileFavouriteToggleProps = {
    productId: string;
    productName: string;
};

const toggleClass =
    "absolute top-0 right-0 z-10 inline-flex size-11 items-center justify-center rounded-none border-0 bg-transparent p-0 text-store-ink transition-[opacity,color,background-color] duration-150 hover:bg-store-surface hover:text-store-sale";
// Mouse users see the heart while the card is hovered or focused; touch
// screens cannot hover, so it always shows there. A saved product keeps it.
const revealOnHoverClass =
    "pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100 focus-visible:opacity-100";

export default function TileFavouriteToggle({
    productId,
    productName,
}: TileFavouriteToggleProps) {
    const { data: user, isLoading } = useGetCurrentUserQuery();
    const favouritesQuery = useGetFavouritesQuery(undefined, { skip: !user });
    const [addFavourite, addState] = useAddFavouriteMutation();
    const [removeFavourite, removeState] = useRemoveFavouriteMutation();
    const favourite = favouritesQuery.data?.find(
        (item) => item.productId === productId,
    );

    if (isLoading) return null;
    if (!user) {
        return (
            <Link
                className={`${toggleClass} ${revealOnHoverClass}`}
                href="/login"
                aria-label={`Sign in to save ${productName}`}
            >
                <HeartIcon className="size-5" />
            </Link>
        );
    }

    return (
        <button
            className={`${toggleClass} ${favourite ? "text-store-sale" : revealOnHoverClass}`}
            type="button"
            aria-pressed={Boolean(favourite)}
            aria-label={`Save ${productName} to favourites`}
            disabled={
                addState.isLoading ||
                removeState.isLoading ||
                favouritesQuery.isLoading
            }
            onClick={() =>
                void (favourite
                    ? removeFavourite(favourite.id)
                    : addFavourite({ productId }))
            }
        >
            <HeartIcon
                className="size-5"
                fill={favourite ? "currentColor" : "none"}
            />
        </button>
    );
}
