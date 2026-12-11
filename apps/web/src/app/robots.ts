import type { MetadataRoute } from "next";
import { siteUrl } from "@/shared/config/site-url";

// Account, checkout and management pages are private and never indexed.
export default function robots(): MetadataRoute.Robots {
    const base = siteUrl();
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: [
                "/admin",
                "/seller",
                "/cart",
                "/checkout",
                "/orders",
                "/profile",
                "/favourites",
                "/compare",
                "/login",
                "/signup",
                "/offline",
                "/backend/",
            ],
        },
        sitemap: new URL("/sitemap.xml", base).href,
        host: base.origin,
    };
}
