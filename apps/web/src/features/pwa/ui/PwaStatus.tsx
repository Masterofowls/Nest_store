"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { serviceWorkerEnabled } from "../lib/service-worker";

function subscribeOnline(onChange: () => void) {
    window.addEventListener("online", onChange);
    window.addEventListener("offline", onChange);
    return () => {
        window.removeEventListener("online", onChange);
        window.removeEventListener("offline", onChange);
    };
}

// Registers the service worker, reports lost connections and offers a new
// version once one has downloaded.
export default function PwaStatus() {
    const online = useSyncExternalStore(
        subscribeOnline,
        () => navigator.onLine,
        () => true,
    );
    const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

    useEffect(() => {
        if (!serviceWorkerEnabled() || !("serviceWorker" in navigator)) return;
        let cancelled = false;
        let reloading = false;
        const onControllerChange = () => {
            if (reloading) return;
            reloading = true;
            window.location.reload();
        };

        async function register() {
            try {
                const registration = await navigator.serviceWorker.register(
                    "/sw.js",
                    { scope: "/" },
                );
                if (cancelled) return;
                const offer = (worker: ServiceWorker | null) => {
                    // A first install has no controller and needs no reload.
                    if (worker && navigator.serviceWorker.controller) {
                        setWaiting(worker);
                    }
                };
                offer(registration.waiting);
                registration.addEventListener("updatefound", () => {
                    const worker = registration.installing;
                    worker?.addEventListener("statechange", () => {
                        if (worker.state === "installed") offer(worker);
                    });
                });
            } catch (error) {
                if (process.env.NODE_ENV !== "production") {
                    console.warn(
                        "[PWA] Service worker registration failed",
                        error,
                    );
                }
            }
        }

        navigator.serviceWorker.addEventListener(
            "controllerchange",
            onControllerChange,
        );
        void register();
        return () => {
            cancelled = true;
            navigator.serviceWorker.removeEventListener(
                "controllerchange",
                onControllerChange,
            );
        };
    }, []);

    return (
        <div
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-center gap-2 px-4 sm:bottom-4"
        >
            {!online && (
                <p className="pointer-events-auto m-0 rounded-tile bg-store-ink px-4 py-3 text-sm text-white shadow-card">
                    You're offline. Saved pages and products still open.
                </p>
            )}
            {waiting && (
                <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-tile bg-store-ink px-4 py-2 text-sm text-white shadow-card">
                    <span>A new version of SelMe is ready.</span>
                    <button
                        type="button"
                        className="min-h-11 border-0 bg-store-surface text-store-ink"
                        onClick={() =>
                            waiting.postMessage({ type: "SKIP_WAITING" })
                        }
                    >
                        Reload
                    </button>
                </div>
            )}
        </div>
    );
}
