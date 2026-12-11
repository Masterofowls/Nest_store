"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import type { CartItem } from "@/entities/cart/model/cart.schema";
import { productHref } from "@/entities/product/model/product.schema";
import {
    discountedUnitCents,
    formatCents,
    priceInCents,
} from "@/features/cart/model/money";
import {
    useGetCurrentUserQuery,
    useGetCartQuery,
    useUpdateCartItemMutation,
    useRemoveCartItemMutation,
} from "@/shared/api/baseApi";
import { canOptimizeImage } from "@/shared/lib/image-hosts";
import { deliveryLabel } from "./productLabels";
import Skeleton from "./Skeleton";

const maximumQuantity = 999;

function isAvailable(item: CartItem) {
    return item.product.stockQuantity >= item.quantity;
}

function itemCountLabel(count: number) {
    return count === 1 ? "1 item" : `${count} items`;
}

// Lines grouped by delivery estimate, soonest first; unknown estimates last.
function groupByDelivery(items: CartItem[]) {
    const groups = new Map<number, CartItem[]>();
    for (const item of items) {
        const days = item.product.deliveryDays ?? Number.POSITIVE_INFINITY;
        groups.set(days, [...(groups.get(days) ?? []), item]);
    }
    return [...groups.entries()]
        .sort(([left], [right]) => left - right)
        .map(([days, groupItems]) => ({
            days,
            label:
                deliveryLabel(Number.isFinite(days) ? days : undefined) ??
                "Delivery date to be confirmed",
            items: groupItems,
        }));
}

function CartLine({
    item,
    selected,
    busy,
    onToggle,
    onQuantity,
    onRemove,
}: {
    item: CartItem;
    selected: boolean;
    busy: boolean;
    onToggle: () => void;
    onQuantity: (quantity: number) => void;
    onRemove: () => void;
}) {
    const checkboxId = useId();
    const available = isAvailable(item);
    const unitCents = discountedUnitCents(
        item.product.price,
        item.product.discountPercent,
    );
    const originalCents = priceInCents(item.product.price);
    const imageUrl = item.product.imageUrl ?? item.product.imageUrls?.[0];
    const maxQuantity = Math.min(item.product.stockQuantity, maximumQuantity);

    return (
        <li className="grid grid-cols-[auto_4.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 py-4 sm:grid-cols-[auto_6rem_minmax(0,1fr)_auto]">
            <div className="pt-1">
                <input
                    id={checkboxId}
                    className="size-5 accent-store-primary"
                    type="checkbox"
                    checked={selected}
                    disabled={!available}
                    onChange={onToggle}
                />
                <label className="sr-only" htmlFor={checkboxId}>
                    Select {item.product.name}
                </label>
            </div>
            <Link
                className="relative block aspect-square overflow-hidden rounded-field bg-store-tile"
                href={productHref(item.product)}
                tabIndex={-1}
                aria-hidden="true"
            >
                {imageUrl && (
                    <Image
                        src={imageUrl}
                        alt=""
                        fill
                        sizes="96px"
                        unoptimized={!canOptimizeImage(imageUrl)}
                        className="object-cover"
                    />
                )}
            </Link>
            <div className="min-w-0">
                <Link
                    className="line-clamp-2 text-sm text-store-ink hover:text-store-primary"
                    href={productHref(item.product)}
                >
                    {item.product.name}
                </Link>
                <p className="mt-1 text-xs text-store-muted">
                    {formatCents(unitCents)} each
                </p>
                {!available && (
                    <p className="mt-1 text-xs font-semibold text-store-danger">
                        {item.product.stockQuantity === 0
                            ? "Out of stock"
                            : `Only ${item.product.stockQuantity} left. Lower the quantity to buy it.`}
                    </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-3">
                    <div className="flex items-center rounded-control bg-store-tile">
                        <button
                            className="min-h-10 min-w-10 bg-transparent px-0 text-lg"
                            type="button"
                            aria-label={`Decrease ${item.product.name} quantity`}
                            disabled={busy || item.quantity <= 1}
                            onClick={() => onQuantity(item.quantity - 1)}
                        >
                            −
                        </button>
                        <span
                            className="min-w-8 text-center text-sm font-semibold"
                            aria-label={`Quantity ${item.quantity}`}
                        >
                            {item.quantity}
                        </span>
                        <button
                            className="min-h-10 min-w-10 bg-transparent px-0 text-lg"
                            type="button"
                            aria-label={`Increase ${item.product.name} quantity`}
                            disabled={busy || item.quantity >= maxQuantity}
                            onClick={() => onQuantity(item.quantity + 1)}
                        >
                            +
                        </button>
                    </div>
                    <button
                        className="min-h-10 bg-transparent px-2 text-sm text-store-muted hover:bg-transparent hover:text-store-danger"
                        type="button"
                        aria-label={`Remove ${item.product.name}`}
                        disabled={busy}
                        onClick={onRemove}
                    >
                        Remove
                    </button>
                </div>
            </div>
            <div className="col-start-3 sm:col-start-4 sm:row-start-1 sm:text-right">
                <p className="text-lg font-bold text-store-ink">
                    {formatCents(unitCents * BigInt(item.quantity))}
                </p>
                {item.product.discountPercent > 0 && (
                    <p className="text-xs text-store-muted">
                        <s>
                            <span className="sr-only">Was </span>
                            {formatCents(originalCents * BigInt(item.quantity))}
                        </s>
                    </p>
                )}
            </div>
        </li>
    );
}

export default function Cart() {
    const {
        data: user,
        isLoading: isLoadingUser,
        isError: isUserError,
    } = useGetCurrentUserQuery();
    const cartQuery = useGetCartQuery(undefined, { skip: !user });
    const [updateCartItem, updateState] = useUpdateCartItemMutation();
    const [removeCartItem, removeState] = useRemoveCartItemMutation();
    // Lines the buyer unticked; new lines start ticked.
    const [deselected, setDeselected] = useState<Set<string>>(new Set());
    const selectAllId = useId();
    const items = cartQuery.data?.items ?? [];
    const availableItems = items.filter(isAvailable);
    const selectedItems = availableItems.filter(
        (item) => !deselected.has(item.id),
    );
    const allSelected =
        availableItems.length > 0 &&
        selectedItems.length === availableItems.length;
    const busy = updateState.isLoading || removeState.isLoading;

    const selectedCount = selectedItems.reduce(
        (sum, item) => sum + item.quantity,
        0,
    );
    const originalTotal = selectedItems.reduce(
        (sum, item) =>
            sum + priceInCents(item.product.price) * BigInt(item.quantity),
        BigInt(0),
    );
    const total = selectedItems.reduce(
        (sum, item) =>
            sum +
            discountedUnitCents(
                item.product.price,
                item.product.discountPercent,
            ) *
                BigInt(item.quantity),
        BigInt(0),
    );
    const savings = originalTotal - total;
    const checkoutHref = allSelected
        ? "/checkout"
        : `/checkout?items=${selectedItems.map((item) => item.id).join(",")}`;

    function toggle(itemId: string) {
        setDeselected((current) => {
            const next = new Set(current);
            if (next.has(itemId)) next.delete(itemId);
            else next.add(itemId);
            return next;
        });
    }

    function toggleAll() {
        setDeselected(
            allSelected
                ? new Set(availableItems.map((item) => item.id))
                : new Set(),
        );
    }

    async function removeSelected() {
        for (const item of selectedItems) {
            try {
                await removeCartItem(item.id).unwrap();
            } catch {
                return;
            }
        }
    }

    if (isLoadingUser) return <Skeleton label="your session" />;
    if (isUserError) return <p role="alert">Couldn't check your session.</p>;
    if (!user)
        return (
            <p>
                <Link href="/login">Sign in</Link> to view your cart.
            </p>
        );

    return (
        <section aria-labelledby="cart-heading">
            <h1 id="cart-heading" className="mb-4">
                Cart
                {items.length > 0 && (
                    <span className="ml-2 text-lg font-normal text-store-muted">
                        {itemCountLabel(
                            items.reduce((sum, item) => sum + item.quantity, 0),
                        )}
                    </span>
                )}
            </h1>
            {cartQuery.isLoading ? <Skeleton label="cart" /> : null}
            {cartQuery.isError && (
                <p role="alert">
                    Couldn't load your cart.{" "}
                    <button
                        type="button"
                        onClick={() => void cartQuery.refetch()}
                    >
                        Retry
                    </button>
                </p>
            )}
            {cartQuery.data && items.length === 0 && (
                <p>
                    Your cart is empty.{" "}
                    <Link href="/catalog">Browse the catalog</Link>
                </p>
            )}
            {items.length > 0 && (
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="min-w-0">
                        {(updateState.isError || removeState.isError) && (
                            <p className="mb-3 text-store-danger" role="alert">
                                Couldn't update your cart. Check available stock
                                and try again.
                            </p>
                        )}
                        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-panel bg-store-tile px-4 py-3">
                            <input
                                id={selectAllId}
                                className="size-5 accent-store-primary"
                                type="checkbox"
                                checked={allSelected}
                                disabled={availableItems.length === 0}
                                onChange={toggleAll}
                            />
                            <label
                                className="font-medium"
                                htmlFor={selectAllId}
                            >
                                Select all
                            </label>
                            <button
                                className="ml-auto min-h-9 bg-transparent px-2 text-sm text-store-danger hover:bg-transparent"
                                type="button"
                                disabled={busy || selectedItems.length === 0}
                                onClick={() => void removeSelected()}
                            >
                                Remove selected
                            </button>
                        </div>
                        {groupByDelivery(items).map((group) => (
                            <section
                                key={group.days}
                                aria-label={group.label}
                                className="mb-4 rounded-panel bg-store-surface px-4 ring-1 ring-store-border"
                            >
                                <h2 className="border-b border-store-border py-3 text-lg text-store-primary">
                                    {group.label}
                                </h2>
                                <ul className="divide-y divide-store-border">
                                    {group.items.map((item) => (
                                        <CartLine
                                            key={item.id}
                                            item={item}
                                            selected={
                                                isAvailable(item) &&
                                                !deselected.has(item.id)
                                            }
                                            busy={busy}
                                            onToggle={() => toggle(item.id)}
                                            onQuantity={(quantity) =>
                                                void updateCartItem({
                                                    id: item.id,
                                                    quantity,
                                                })
                                            }
                                            onRemove={() =>
                                                void removeCartItem(item.id)
                                            }
                                        />
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>

                    <aside
                        aria-label="Order summary"
                        className="rounded-panel bg-store-surface p-5 shadow-card ring-1 ring-store-border lg:sticky lg:top-24"
                    >
                        {selectedItems.length > 0 ? (
                            <Link
                                className="flex min-h-12 w-full items-center justify-center rounded-control bg-store-primary px-5 font-semibold text-white hover:bg-store-primary-hover hover:text-white"
                                href={checkoutHref}
                            >
                                Continue to checkout
                            </Link>
                        ) : (
                            <p className="rounded-control bg-store-tile px-4 py-3 text-center text-sm text-store-muted">
                                Select items to continue to checkout.
                            </p>
                        )}
                        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-2 text-sm">
                            <dt className="text-store-muted">
                                {itemCountLabel(selectedCount)}
                            </dt>
                            <dd>{formatCents(originalTotal)}</dd>
                            {savings > BigInt(0) && (
                                <>
                                    <dt className="text-store-muted">
                                        Discount
                                    </dt>
                                    <dd className="font-semibold text-store-sale">
                                        −{formatCents(savings)}
                                    </dd>
                                </>
                            )}
                            <dt className="border-t border-store-border pt-3 text-lg font-bold">
                                Total
                            </dt>
                            <dd className="border-t border-store-border pt-3 text-lg font-bold">
                                {formatCents(total)}
                            </dd>
                        </dl>
                        <p className="mt-3 text-xs text-store-muted">
                            Payment is a test step. No money is taken.
                        </p>
                    </aside>
                </div>
            )}
        </section>
    );
}
