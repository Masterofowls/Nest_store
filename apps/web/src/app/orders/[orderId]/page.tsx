import { Suspense } from "react";
import type { Metadata } from "next";
import OrderDetail from "@/components/OrderDetail";

export const metadata: Metadata = {
    title: "Order details",
    robots: { index: false, follow: false },
};
export const instant = false;

type OrderPageProps = {
    params: Promise<{ orderId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function OrderDetailPageContent({
    params,
    searchParams,
}: OrderPageProps) {
    const [{ orderId }, query] = await Promise.all([params, searchParams]);
    return <OrderDetail orderId={orderId} placed={query.placed === "1"} />;
}

export default function OrderDetailPage({
    params,
    searchParams,
}: OrderPageProps) {
    return (
        <main>
            <Suspense
                fallback={
                    <output aria-busy="true">Loading order details…</output>
                }
            >
                <OrderDetailPageContent
                    params={params}
                    searchParams={searchParams}
                />
            </Suspense>
        </main>
    );
}
