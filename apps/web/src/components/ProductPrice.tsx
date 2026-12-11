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

    // A reduced price is red, followed by the struck-through original and
    // the discount as a red label.
    return (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="sr-only">Price</span>
            <strong
                className={`font-display leading-tight font-bold tracking-[-0.02em] ${size === "large" ? "text-[2rem]" : "text-xl"} ${hasDiscount ? "text-store-sale" : "text-store-ink"}`}
            >
                {current}
            </strong>
            {hasDiscount && (
                <>
                    <s
                        className={`text-store-muted ${size === "large" ? "text-base" : "text-xs"}`}
                    >
                        <span className="sr-only">Was </span>
                        {original}
                    </s>
                    <span
                        className={`rounded-md bg-store-sale px-1 font-bold text-store-tag-ink ${size === "large" ? "text-sm" : "text-[0.6875rem]"}`}
                    >
                        −{discountPercent}%
                    </span>
                </>
            )}
        </p>
    );
}
