import type { Metadata } from "next";
import Link from "next/link";
import RetryButton from "@/features/pwa/ui/RetryButton";

export const metadata: Metadata = {
    title: "You're offline",
    robots: { index: false, follow: false },
};

// Served by the service worker when a page can't load without a connection.
export default function OfflinePage() {
    return (
        <main className="mx-auto grid max-w-xl gap-4 py-10 text-center">
            <h1>You're offline</h1>
            <p className="m-0 text-store-muted">
                This page isn't saved on this device. Pages and products you
                opened before still work. Reconnect to see the rest.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
                <RetryButton />
                <Link
                    className="inline-flex min-h-11 items-center rounded-control px-5 font-medium"
                    href="/"
                >
                    Go to the home page
                </Link>
            </div>
        </main>
    );
}
