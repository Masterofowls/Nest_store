"use client";

import { useDeferredValue, useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
    useAddCartItemMutation,
    useGetCurrentUserQuery,
    useGetFavouriteListQuery,
    useRemoveFavouriteMutation,
} from "@/shared/api/baseApi";
import type {
    Favourite,
    FavouriteSort,
} from "@/entities/favourite/model/favourite.schema";
import {
    amountInCents,
    discountedUnitCents,
    formatCents,
} from "@/features/cart/model/money";
import Skeleton from "./Skeleton";
import { HeartIcon } from "./StoreIcons";

const sortLabels: Record<FavouriteSort, string> = {
    newest: "Recently added",
    oldest: "Added first",
    price_asc: "Cheapest first",
    price_desc: "Most expensive first",
    discount: "Biggest discount",
    name: "Name A–Z",
};

export default function Favourites() {
    const {
        data: user,
        isLoading: isLoadingUser,
        isError: isUserError,
    } = useGetCurrentUserQuery();
    const searchId = useId();
    const sortId = useId();
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState<FavouriteSort>("newest");
    const [inStock, setInStock] = useState(false);
    const deferredSearch = useDeferredValue(search);
    const favouritesQuery = useGetFavouriteListQuery(
        { search: deferredSearch, sort, inStock },
        { skip: !user },
    );
    const [removeFavourite, removeState] = useRemoveFavouriteMutation();
    const [addCartItem, addState] = useAddCartItemMutation();
    const [status, setStatus] = useState("");
    const filtered = deferredSearch.trim() !== "" || inStock;
    const items = favouritesQuery.data ?? [];

    if (isLoadingUser) return <Skeleton label="your session" />;
    if (isUserError) return <p role="alert">Couldn't check your session.</p>;
    if (!user)
        return (
            <p>
                <Link href="/login">Sign in</Link> to view your favourites.
            </p>
        );

    async function addToCart(item: Favourite) {
        if (!item.productId) return;
        setStatus("");
        try {
            await addCartItem({
                productId: item.productId,
                quantity: 1,
            }).unwrap();
            setStatus(`${item.productName} added to your cart.`);
        } catch {
            setStatus(
                `Couldn't add ${item.productName} to your cart. It may be out of stock.`,
            );
        }
    }

    return (
        <section aria-labelledby="favourites-heading" className="grid gap-6">
            <div className="flex flex-wrap items-baseline gap-3">
                <h1 id="favourites-heading" className="m-0">
                    Your favourites
                </h1>
                {favouritesQuery.isSuccess && !filtered && (
                    <span className="text-store-muted">
                        {items.length} {items.length === 1 ? "item" : "items"}
                    </span>
                )}
            </div>
            <search className="flex flex-col gap-3 rounded-panel bg-store-tile p-4 sm:flex-row sm:flex-wrap sm:items-end">
                <div className="grid min-w-0 flex-1 gap-1">
                    <label htmlFor={searchId} className="font-medium">
                        Search favourites
                    </label>
                    <input
                        id={searchId}
                        type="search"
                        value={search}
                        maxLength={200}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>
                <div className="grid gap-1">
                    <label htmlFor={sortId} className="font-medium">
                        Sort by
                    </label>
                    <select
                        id={sortId}
                        value={sort}
                        onChange={(event) =>
                            setSort(event.target.value as FavouriteSort)
                        }
                    >
                        {Object.entries(sortLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </div>
                <label className="flex min-h-11 items-center gap-2">
                    <input
                        type="checkbox"
                        checked={inStock}
                        onChange={(event) => setInStock(event.target.checked)}
                    />
                    In stock only
                </label>
            </search>
            {favouritesQuery.isLoading ? <Skeleton label="favourites" /> : null}
            {favouritesQuery.isError && (
                <p role="alert">
                    Couldn't load your favourites.{" "}
                    <button
                        type="button"
                        onClick={() => void favouritesQuery.refetch()}
                    >
                        Retry
                    </button>
                </p>
            )}
            {favouritesQuery.isSuccess && items.length === 0 && (
                <div className="grid justify-items-start gap-2">
                    {filtered ? (
                        <p className="m-0">
                            Nothing matches these filters. Clear the search or
                            show items that are out of stock.
                        </p>
                    ) : (
                        <>
                            <p className="m-0">
                                You haven't saved any favourites.
                            </p>
                            <Link href="/catalog">Browse the catalog</Link>
                        </>
                    )}
                </div>
            )}
            {removeState.isError && (
                <p role="alert">Couldn't remove this favourite. Try again.</p>
            )}
            <p aria-live="polite" className="m-0 min-h-6">
                {status}
            </p>
            {items.length > 0 && (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-4">
                    {items.map((item) => (
                        <FavouriteCard
                            key={item.id}
                            item={item}
                            removing={removeState.isLoading}
                            adding={addState.isLoading}
                            onRemove={() => void removeFavourite(item.id)}
                            onAdd={() => void addToCart(item)}
                        />
                    ))}
                </ul>
            )}
        </section>
    );
}

type FavouriteCardProps = {
    item: Favourite;
    removing: boolean;
    adding: boolean;
    onRemove: () => void;
    onAdd: () => void;
};

function FavouriteCard({
    item,
    removing,
    adding,
    onRemove,
    onAdd,
}: FavouriteCardProps) {
    const price = item.price ?? null;
    const discount = item.discountPercent ?? 0;
    const available = item.productId !== null && price !== null;
    const inStock = (item.stockQuantity ?? 0) > 0;

    return (
        <li className="relative flex flex-col gap-2 rounded-tile">
            <div className="relative aspect-[3/4] overflow-hidden rounded-tile bg-store-tile">
                {item.imageUrl ? (
                    <Image
                        src={item.imageUrl}
                        alt=""
                        fill
                        sizes="(min-width: 768px) 15rem, 50vw"
                        className="object-cover"
                        unoptimized
                    />
                ) : (
                    <HeartIcon
                        className="absolute inset-0 m-auto text-store-border"
                        width={48}
                        height={48}
                    />
                )}
                {available && discount > 0 && (
                    <span className="absolute top-2 left-2 rounded-control bg-store-sale px-2 py-0.5 text-sm font-semibold text-white">
                        −{discount}%
                    </span>
                )}
            </div>
            {available && price && (
                <p className="m-0 flex flex-wrap items-baseline gap-2">
                    <span
                        className={`text-xl font-bold ${discount > 0 ? "text-store-sale" : ""}`}
                    >
                        {formatCents(discountedUnitCents(price, discount))}
                    </span>
                    {discount > 0 && (
                        <s className="text-sm text-store-muted">
                            {formatCents(amountInCents(price))}
                        </s>
                    )}
                </p>
            )}
            {item.productId ? (
                <Link
                    href={`/products/${item.productId}`}
                    className="line-clamp-2 text-store-ink"
                >
                    {item.productName}
                </Link>
            ) : (
                <span className="line-clamp-2">{item.productName}</span>
            )}
            {!available ? (
                <span className="text-sm text-store-muted">No longer sold</span>
            ) : !inStock ? (
                <span className="text-sm text-store-muted">Out of stock</span>
            ) : null}
            <div className="mt-auto flex flex-wrap gap-2">
                {available && inStock && (
                    <button
                        type="button"
                        className="flex-1 border-0 bg-store-primary text-white hover:bg-store-primary-hover"
                        disabled={adding}
                        onClick={onAdd}
                        aria-label={`Add ${item.productName} to cart`}
                    >
                        To cart
                    </button>
                )}
                <button type="button" disabled={removing} onClick={onRemove}>
                    Remove
                </button>
            </div>
        </li>
    );
}
