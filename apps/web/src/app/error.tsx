"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function RouteError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        if (process.env.NODE_ENV === "development") {
            console.error("[RouteError]", error);
        }
    }, [error]);

    return (
        <main>
            <h1>This page couldn't load</h1>
            <p role="alert">
                Something failed while showing this page. Try again, or go back
                to the home page.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
                <button type="button" onClick={reset}>
                    Try again
                </button>
                <Link href="/">Go home</Link>
            </div>
        </main>
    );
}
