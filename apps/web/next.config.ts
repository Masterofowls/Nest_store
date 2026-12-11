import type { NextConfig } from "next";
import { optimizedImageHosts } from "./src/shared/lib/image-hosts";

const nextConfig: NextConfig = {
    /* config options here */
    cacheComponents: true,
    partialPrefetching: true,
    images: {
        remotePatterns: optimizedImageHosts.map((host) => ({ ...host })),
    },
    async headers() {
        return [
            {
                // Browsers must always check for a new worker version.
                source: "/sw.js",
                headers: [
                    {
                        key: "Cache-Control",
                        value: "no-cache, no-store, must-revalidate",
                    },
                    {
                        key: "Content-Type",
                        value: "application/javascript; charset=utf-8",
                    },
                ],
            },
        ];
    },
    async rewrites() {
        // Browsers reach the API through /backend in every environment, so
        // auth cookies stay first-party on the web app's domain.
        if (
            process.env.NODE_ENV !== "development" &&
            process.env.API_ORIGIN === undefined
        ) {
            console.warn("API_ORIGIN is not set; /backend is not proxied.");
            return [];
        }

        const origin = process.env.API_ORIGIN ?? "http://localhost:3000";
        if (process.env.API_ORIGIN === undefined) {
            console.warn(
                "API_ORIGIN is not set; using http://localhost:3000 for development.",
            );
        }

        if (!URL.canParse(origin)) {
            throw new Error("API_ORIGIN must be a valid HTTP or HTTPS origin.");
        }

        const url = new URL(origin);
        if (
            (url.protocol !== "http:" && url.protocol !== "https:") ||
            url.href !== `${url.origin}/`
        ) {
            throw new Error("API_ORIGIN must be a valid HTTP or HTTPS origin.");
        }

        return [
            {
                source: "/backend/:path*",
                destination: `${url.origin}/:path*`,
            },
        ];
    },
};

export default nextConfig;
