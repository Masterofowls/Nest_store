"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import type { DeliveryAddress } from "@/entities/address/model/address.schema";
import AddressBook from "@/features/address/ui/AddressBook";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    useGetCurrentUserQuery,
    useGetCartQuery,
    useCheckoutMutation,
    useGetAddressesQuery,
} from "@/shared/api/baseApi";
import type { CheckoutRequest } from "@/shared/api/baseApi";
import { getErrorStatus } from "@/shared/api/response";
import { discountedUnitCents, formatCents } from "@/features/cart/model/money";
import { paymentSchema } from "@/features/checkout/model/payment.schema";
import Skeleton from "./Skeleton";
import { CardIcon, CashIcon, PhoneIcon, TruckIcon } from "./StoreIcons";

type DeliveryMethod = "courier" | "pickup";
type PaymentMethod = "card" | "sbp" | "cash";

const deliveryOptions: {
    value: DeliveryMethod;
    title: string;
    detail: string;
}[] = [
    {
        value: "courier",
        title: "Courier",
        detail: "To the door at the chosen address",
    },
    {
        value: "pickup",
        title: "Pickup point",
        detail: "Nearest pickup point to the chosen address",
    },
];

const paymentOptions: {
    value: PaymentMethod;
    title: string;
    detail: string;
    Icon: typeof CardIcon;
}[] = [
    {
        value: "card",
        title: "Bank card",
        detail: "Paid now with a test card",
        Icon: CardIcon,
    },
    {
        value: "sbp",
        title: "Faster Payments (SBP)",
        detail: "Paid now through a simulated bank app",
        Icon: PhoneIcon,
    },
    {
        value: "cash",
        title: "On delivery",
        detail: "Pay the courier or at the pickup point",
        Icon: CashIcon,
    },
];

type CheckoutProps = {
    // Cart item IDs chosen in the cart; without them the whole cart is ordered.
    itemIds?: string[];
};

export default function Checkout({ itemIds }: CheckoutProps) {
    const router = useRouter();
    const {
        data: user,
        isLoading: isLoadingUser,
        isError: isUserError,
    } = useGetCurrentUserQuery();
    const cartQuery = useGetCartQuery(undefined, { skip: !user });
    const [checkout, checkoutState] = useCheckoutMutation();
    const addressesQuery = useGetAddressesQuery(undefined, { skip: !user });
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [error, setError] = useState("");
    const [deliveryMethod, setDeliveryMethod] =
        useState<DeliveryMethod>("courier");
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
    const [chosenAddress, setChosenAddress] = useState<DeliveryAddress | null>(
        null,
    );
    const addresses = addressesQuery.data ?? [];
    // The buyer's pick wins; otherwise the default (first) saved address.
    const address =
        (chosenAddress &&
            addresses.find((item) => item.id === chosenAddress.id)) ??
        chosenAddress ??
        addresses[0] ??
        null;
    const cartItems = cartQuery.data?.items ?? [];
    const selected = itemIds ? new Set(itemIds) : null;
    const items = selected
        ? cartItems.filter((item) => selected.has(item.id))
        : cartItems;
    const total = items.reduce(
        (sum, item) =>
            sum +
            discountedUnitCents(
                item.product.price,
                item.product.discountPercent,
            ) *
                BigInt(item.quantity),
        BigInt(0),
    );

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        if (!address) {
            setError("Choose a delivery address first.");
            return;
        }
        let payment: CheckoutRequest["payment"];
        if (paymentMethod === "card") {
            const formData = new FormData(event.currentTarget);
            const result = paymentSchema.safeParse({
                cardholderName: formData.get("cardholderName"),
                cardNumber: formData.get("cardNumber"),
                expiry: formData.get("expiry"),
                cvc: formData.get("cvc"),
            });
            if (!result.success) {
                const errors: Record<string, string> = {};
                for (const issue of result.error.issues) {
                    const key = String(issue.path[0]);
                    errors[key] ??= issue.message;
                }
                setFieldErrors(errors);
                return;
            }
            // Only the last four digits leave the browser, for the receipt.
            payment = {
                method: "card",
                cardLast4: result.data.cardNumber.slice(-4),
            };
        } else {
            payment = { method: paymentMethod };
        }
        setFieldErrors({});
        try {
            const order = await checkout({
                idempotencyKey: globalThis.crypto.randomUUID(),
                itemIds: selected ? items.map((item) => item.id) : undefined,
                delivery: {
                    method: deliveryMethod,
                    address: address.address,
                    lat: Number(address.lat),
                    lng: Number(address.lng),
                },
                payment,
            }).unwrap();
            router.push(`/orders/${order.id}?placed=1`);
        } catch (checkoutError) {
            setError(
                getErrorStatus(checkoutError) === 409
                    ? "Your cart changed or an item is out of stock. Review your cart and try again."
                    : "Couldn't place your order. Try again.",
            );
        }
    }

    if (isLoadingUser) return <Skeleton label="your session" />;
    if (isUserError) return <p role="alert">Couldn't check your session.</p>;
    if (!user)
        return (
            <p>
                <Link href="/login">Sign in</Link> to continue to checkout.
            </p>
        );

    return (
        <section aria-labelledby="checkout-heading">
            <h1 id="checkout-heading">Checkout</h1>
            {cartQuery.isLoading ? <Skeleton label="order summary" /> : null}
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
                    {cartItems.length > 0
                        ? "The items you selected are no longer in your cart. "
                        : "Your cart is empty. "}
                    <Link href={cartItems.length > 0 ? "/cart" : "/catalog"}>
                        {cartItems.length > 0
                            ? "Back to cart"
                            : "Browse the catalog"}
                    </Link>
                </p>
            )}
            {items.length > 0 && (
                <form
                    className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
                    onSubmit={(event) => void handleSubmit(event)}
                    autoComplete="off"
                    noValidate
                >
                    <div className="grid gap-8">
                        <fieldset className="grid gap-3 border-0 p-0">
                            <legend className="mb-3 text-xl font-semibold">
                                Delivery
                            </legend>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {deliveryOptions.map((option) => (
                                    <label
                                        key={option.value}
                                        className="grid cursor-pointer grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 rounded-tile border border-store-border p-4 has-[:checked]:border-store-primary has-[:checked]:bg-store-primary-soft"
                                    >
                                        <input
                                            type="radio"
                                            name="deliveryMethod"
                                            className="mt-1"
                                            value={option.value}
                                            checked={
                                                deliveryMethod === option.value
                                            }
                                            onChange={() =>
                                                setDeliveryMethod(option.value)
                                            }
                                        />
                                        <span className="font-semibold">
                                            {option.title}
                                        </span>
                                        <span className="col-start-2 text-sm text-store-muted">
                                            {option.detail}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <AddressBook
                            headingLevel="h3"
                            selectedId={address?.id ?? null}
                            onSelect={setChosenAddress}
                        />
                        <fieldset className="grid gap-3 border-0 p-0">
                            <legend className="mb-3 text-xl font-semibold">
                                Payment
                            </legend>
                            <p className="m-0 text-sm text-store-muted">
                                Test payment. No money is charged.
                            </p>
                            <div className="grid gap-3 sm:grid-cols-3">
                                {paymentOptions.map(
                                    ({ value, title, detail, Icon }) => (
                                        <label
                                            key={value}
                                            className="flex cursor-pointer flex-col gap-2 rounded-tile border border-store-border p-4 has-[:checked]:border-store-primary has-[:checked]:bg-store-primary-soft"
                                        >
                                            <span className="flex items-center gap-2">
                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    value={value}
                                                    checked={
                                                        paymentMethod === value
                                                    }
                                                    onChange={() =>
                                                        setPaymentMethod(value)
                                                    }
                                                />
                                                <Icon className="text-store-primary" />
                                                <span className="font-semibold">
                                                    {title}
                                                </span>
                                            </span>
                                            <span className="text-sm text-store-muted">
                                                {detail}
                                            </span>
                                        </label>
                                    ),
                                )}
                            </div>
                            {paymentMethod === "card" && (
                                <fieldset className="mt-4 grid gap-1 rounded-tile bg-store-tile p-4">
                                    <legend>Card details</legend>
                                    <div className="mb-3">
                                        <label
                                            className="mb-2 block font-medium"
                                            htmlFor="cardholderName"
                                        >
                                            Cardholder name
                                        </label>
                                        <input
                                            className="w-full"
                                            id="cardholderName"
                                            name="cardholderName"
                                            autoComplete="off"
                                            required
                                            aria-describedby={
                                                fieldErrors.cardholderName
                                                    ? "cardholderName-error"
                                                    : undefined
                                            }
                                        />
                                        {fieldErrors.cardholderName && (
                                            <p
                                                id="cardholderName-error"
                                                role="alert"
                                            >
                                                {fieldErrors.cardholderName}
                                            </p>
                                        )}
                                    </div>
                                    <div className="mb-3">
                                        <label
                                            className="mb-2 block font-medium"
                                            htmlFor="cardNumber"
                                        >
                                            Card number
                                        </label>
                                        <input
                                            className="w-full"
                                            id="cardNumber"
                                            name="cardNumber"
                                            inputMode="numeric"
                                            autoComplete="off"
                                            maxLength={16}
                                            required
                                            aria-describedby={
                                                fieldErrors.cardNumber
                                                    ? "cardNumber-error"
                                                    : undefined
                                            }
                                        />
                                        {fieldErrors.cardNumber && (
                                            <p
                                                id="cardNumber-error"
                                                role="alert"
                                            >
                                                {fieldErrors.cardNumber}
                                            </p>
                                        )}
                                    </div>
                                    <div className="mb-3">
                                        <label
                                            className="mb-2 block font-medium"
                                            htmlFor="expiry"
                                        >
                                            Expiry (MM/YY)
                                        </label>
                                        <input
                                            className="w-full"
                                            id="expiry"
                                            name="expiry"
                                            autoComplete="off"
                                            maxLength={5}
                                            placeholder="MM/YY"
                                            required
                                            aria-describedby={
                                                fieldErrors.expiry
                                                    ? "expiry-error"
                                                    : undefined
                                            }
                                        />
                                        {fieldErrors.expiry && (
                                            <p id="expiry-error" role="alert">
                                                {fieldErrors.expiry}
                                            </p>
                                        )}
                                    </div>
                                    <div className="mb-3">
                                        <label
                                            className="mb-2 block font-medium"
                                            htmlFor="cvc"
                                        >
                                            CVC
                                        </label>
                                        <input
                                            className="w-full"
                                            id="cvc"
                                            name="cvc"
                                            inputMode="numeric"
                                            autoComplete="off"
                                            maxLength={4}
                                            required
                                            aria-describedby={
                                                fieldErrors.cvc
                                                    ? "cvc-error"
                                                    : undefined
                                            }
                                        />
                                        {fieldErrors.cvc && (
                                            <p id="cvc-error" role="alert">
                                                {fieldErrors.cvc}
                                            </p>
                                        )}
                                    </div>
                                </fieldset>
                            )}
                        </fieldset>
                    </div>
                    <section
                        className="grid gap-4 rounded-panel bg-store-tile p-6 lg:sticky lg:top-24"
                        aria-labelledby="checkout-summary-heading"
                    >
                        <h2 id="checkout-summary-heading" className="m-0">
                            Order summary
                        </h2>
                        <ul className="grid gap-2">
                            {items.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex justify-between gap-3"
                                >
                                    <span className="min-w-0">
                                        {item.product.name} × {item.quantity}
                                    </span>
                                    <span className="shrink-0">
                                        {formatCents(
                                            discountedUnitCents(
                                                item.product.price,
                                                item.product.discountPercent,
                                            ) * BigInt(item.quantity),
                                        )}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <p className="m-0 flex items-center gap-2 text-sm text-store-muted">
                            <TruckIcon width={18} height={18} />
                            {deliveryMethod === "courier"
                                ? "Courier delivery, free"
                                : "Pickup point, free"}
                        </p>
                        <p className="m-0 flex justify-between text-xl font-bold">
                            <span>Total</span>
                            <span>{formatCents(total)}</span>
                        </p>
                        {error && <p role="alert">{error}</p>}
                        <button
                            className="min-h-12 border-0 bg-store-primary text-white hover:bg-store-primary-hover"
                            type="submit"
                            disabled={checkoutState.isLoading || !address}
                        >
                            {checkoutState.isLoading
                                ? "Placing order…"
                                : paymentMethod === "cash"
                                  ? "Place order"
                                  : "Pay and place order"}
                        </button>
                        {!address && addressesQuery.isSuccess && (
                            <p className="m-0 text-sm text-store-muted">
                                Add a delivery address to continue.
                            </p>
                        )}
                    </section>
                </form>
            )}
        </section>
    );
}
