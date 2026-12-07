import {
    discountedUnitCents,
    formatCents,
    priceInCents,
} from "@/features/cart/model/money";

type ProductPriceProps = {
    price: string;
    discountPercent: number;
    size?: "regular" | "large";
};

function readPrices(price: string, discountPercent: number) {
    try {
        return {
            current: formatCents(discountedUnitCents(price, discountPercent)),
            original: formatCents(priceInCents(price)),
        };
    } catch {
        return { current: price, original: price };
    }
}

export default function ProductPrice({
    price,
    discountPercent,
    size = "regular",
}: ProductPriceProps) {
    const hasDiscount = discountPercent > 0;
    const { current, original } = readPrices(price, discountPercent);

    // A reduced price is orange next to the struck-through original.
    return (
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="sr-only">Price</span>
            <strong
                className={`font-display leading-tight font-semibold tracking-[-0.01em] ${size === "large" ? "text-3xl" : "text-lg"} ${hasDiscount ? "text-store-sale" : "text-store-ink"}`}
            >
                {current}
            </strong>
            {hasDiscount && (
                <span className="text-sm text-store-muted">
                    <s>
                        <span className="sr-only">Was </span>
                        {original}
                    </s>{" "}
                    −{discountPercent}%
                </span>
            )}
        </p>
    );
}
