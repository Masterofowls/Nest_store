import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        id: "/",
        name: "SelMe marketplace",
        short_name: "SelMe",
        description:
            "Electronics, home goods and clothing from independent sellers.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait-primary",
        background_color: "#ffffff",
        theme_color: "#1250f0",
        lang: "en",
        categories: ["shopping"],
        icons: [
            { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
            {
                src: "/icons/maskable-512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "maskable",
            },
        ],
        shortcuts: [
            { name: "Catalog", url: "/catalog" },
            { name: "Cart", url: "/cart" },
            { name: "My orders", url: "/orders" },
            { name: "Favourites", url: "/favourites" },
        ],
    };
}
