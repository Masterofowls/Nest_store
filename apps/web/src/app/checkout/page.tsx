import type { Metadata } from "next";
import { z } from "zod";
import Checkout from "@/components/Checkout";

export const metadata: Metadata = {
    title: "Checkout",
    robots: { index: false, follow: false },
};

const itemIdsSchema = z.array(z.uuid()).min(1).max(100);

// The cart sends its selection as ?items=id,id; anything else orders the cart.
function readItemIds(value: string | string[] | undefined) {
    if (typeof value !== "string") return undefined;
    const ids = [...new Set(value.split(",").map((id) => id.trim()))];
    const parsed = itemIdsSchema.safeParse(ids);
    return parsed.success ? parsed.data : undefined;
}

export default async function CheckoutPage({
    searchParams,
}: PageProps<"/checkout">) {
    const { items } = await searchParams;
    return (
        <main>
            <Checkout itemIds={readItemIds(items)} />
        </main>
    );
}
