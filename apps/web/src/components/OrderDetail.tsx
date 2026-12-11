"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import {
    useCancelOrderMutation,
    useGetCurrentUserQuery,
    useGetOrderQuery,
} from "@/shared/api/baseApi";
import type { OrderDetail as Order } from "@/entities/order/model/order.schema";
import { amountInCents, formatCents } from "@/features/cart/model/money";
import OrderPass, { orderCode } from "./OrderPass";
import Skeleton from "./Skeleton";
import { CheckIcon, MapPinIcon } from "./StoreIcons";

const AddressMap = dynamic(() => import("@/features/address/ui/AddressMap"), {
    ssr: false,
    loading: () => (
        <div className="h-56 w-full animate-pulse rounded-tile bg-store-tile" />
    ),
});

type OrderDetailProps = { orderId: string; placed?: boolean };

const dateTime = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
});

function paymentText(order: Order) {
    const method =
        order.paymentMethod === "card"
            ? `Card ending ${order.cardLast4 ?? "····"}`
            : order.paymentMethod === "sbp"
              ? "Faster Payments (SBP)"
              : order.paymentMethod === "cash"
                ? "On delivery"
                : "Not selected";
    const status =
        order.paymentStatus === "paid"
            ? "Paid"
            : order.paymentStatus === "refunded"
              ? "Refunded"
              : order.paymentMethod === "cash"
                ? "Due on delivery"
                : "Not paid";
    return { method, status };
}

export default function OrderDetail({ orderId, placed }: OrderDetailProps) {
    const {
        data: user,
        isLoading: isLoadingUser,
        isError: isUserError,
    } = useGetCurrentUserQuery();
    const orderQuery = useGetOrderQuery(orderId, { skip: !user });
    const [cancelOrder, cancelState] = useCancelOrderMutation();

    if (isLoadingUser) return <Skeleton label="your session" />;
    if (isUserError) return <p role="alert">Couldn't check your session.</p>;
    if (!user)
        return (
            <p>
                <Link href="/login">Sign in</Link> to view this order.
            </p>
        );

    const order = orderQuery.data;
    const payment = order ? paymentText(order) : null;
    const lat = Number(order?.deliveryLat);
    const lng = Number(order?.deliveryLng);
    const hasPoint =
        order?.deliveryLat != null &&
        Number.isFinite(lat) &&
        Number.isFinite(lng);

    return (
        <section aria-labelledby="order-heading" className="grid gap-6">
            <h1 id="order-heading" className="m-0">
                {order ? `Order ${orderCode(order.id)}` : "Order details"}
            </h1>
            {orderQuery.isLoading ? <Skeleton label="order details" /> : null}
            {orderQuery.isError && (
                <p role="alert">
                    Couldn't load this order.{" "}
                    <button
                        type="button"
                        onClick={() => void orderQuery.refetch()}
                    >
                        Retry
                    </button>
                </p>
            )}
            {order && payment && (
                <>
                    {placed && order.status !== "cancelled" && (
                        <output className="m-0 flex items-center gap-3 rounded-tile bg-store-primary-soft p-4 font-medium">
                            <CheckIcon className="shrink-0 text-store-success" />
                            {order.paymentStatus === "paid"
                                ? "Payment received. Your order is placed."
                                : "Your order is placed. Pay on delivery."}
                        </output>
                    )}
                    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                        <div className="grid gap-6">
                            <dl className="m-0 grid gap-3 rounded-panel bg-store-tile p-5 sm:grid-cols-2">
                                <div>
                                    <dt className="text-sm text-store-muted">
                                        Placed
                                    </dt>
                                    <dd className="m-0">
                                        <time dateTime={order.createdAt}>
                                            {dateTime.format(
                                                new Date(order.createdAt),
                                            )}
                                        </time>
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-sm text-store-muted">
                                        Order status
                                    </dt>
                                    <dd className="m-0">
                                        <p className="m-0">
                                            Status: {order.status}
                                        </p>
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-sm text-store-muted">
                                        Payment
                                    </dt>
                                    <dd className="m-0">{payment.method}</dd>
                                </div>
                                <div>
                                    <dt className="text-sm text-store-muted">
                                        Payment status
                                    </dt>
                                    <dd className="m-0">{payment.status}</dd>
                                </div>
                            </dl>
                            {order.deliveryAddress && (
                                <section
                                    aria-labelledby="order-delivery-heading"
                                    className="grid gap-3"
                                >
                                    <h2
                                        id="order-delivery-heading"
                                        className="m-0"
                                    >
                                        {order.deliveryMethod === "pickup"
                                            ? "Pickup near"
                                            : "Courier delivery to"}
                                    </h2>
                                    <p className="m-0 flex items-start gap-2">
                                        <MapPinIcon className="mt-0.5 shrink-0 text-store-primary" />
                                        {order.deliveryAddress}
                                    </p>
                                    {hasPoint && (
                                        <AddressMap
                                            point={{ lat, lng }}
                                            label="Map of the delivery address"
                                            className="relative z-0 h-56 w-full overflow-hidden rounded-tile border border-store-border bg-store-tile"
                                        />
                                    )}
                                </section>
                            )}
                            <section
                                aria-labelledby="order-items-heading"
                                className="grid gap-3"
                            >
                                <h2 id="order-items-heading" className="m-0">
                                    Items
                                </h2>
                                <ul className="grid gap-2">
                                    {order.items.map((item) => (
                                        <li
                                            key={item.id}
                                            className="flex flex-wrap justify-between gap-2 border-b border-store-border pb-2"
                                        >
                                            <span>
                                                {item.productId ? (
                                                    <Link
                                                        href={`/products/${item.productId}`}
                                                    >
                                                        {item.productName}
                                                    </Link>
                                                ) : (
                                                    item.productName
                                                )}
                                                {` × ${item.quantity}`}
                                            </span>
                                            <span>
                                                {formatCents(
                                                    amountInCents(
                                                        item.unitPrice,
                                                    ),
                                                )}{" "}
                                                each
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                <p className="m-0 flex justify-between text-xl font-bold">
                                    <span>Total</span>
                                    <span>
                                        {formatCents(
                                            amountInCents(order.totalAmount),
                                        )}
                                    </span>
                                </p>
                            </section>
                            {cancelState.isError && (
                                <p role="alert">
                                    Couldn't cancel this order. It may no longer
                                    be pending.
                                </p>
                            )}
                            {order.status === "pending" && (
                                <button
                                    type="button"
                                    className="justify-self-start"
                                    disabled={cancelState.isLoading}
                                    onClick={() => void cancelOrder(order.id)}
                                >
                                    {cancelState.isLoading
                                        ? "Cancelling…"
                                        : "Cancel order"}
                                </button>
                            )}
                        </div>
                        <OrderPass
                            orderId={order.id}
                            cancelled={order.status === "cancelled"}
                            pickup={order.deliveryMethod === "pickup"}
                        />
                    </div>
                </>
            )}
        </section>
    );
}
