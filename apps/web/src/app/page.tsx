import type { Metadata } from "next";
import Dashboard from "@/components/Dashboard";
import PublicBanners from "@/features/management/ui/PublicBanners";
import { serializeStructuredData } from "./products/[productId]/product-metadata";
import { siteUrl } from "@/shared/config/site-url";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Lets search engines show a sitelinks search box that opens the catalog.
function siteStructuredData() {
    const origin = siteUrl().origin;
    return [
        {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "SelMe",
            url: `${origin}/`,
            potentialAction: {
                "@type": "SearchAction",
                target: {
                    "@type": "EntryPoint",
                    urlTemplate: `${origin}/catalog?search={search_term_string}`,
                },
                "query-input": "required name=search_term_string",
            },
        },
        {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "SelMe",
            url: `${origin}/`,
        },
    ];
}

export default function Home() {
    return (
        <main>
            <script
                type="application/ld+json"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: serialized JSON with "<" escaped
                dangerouslySetInnerHTML={{
                    __html: serializeStructuredData(siteStructuredData()),
                }}
            />
            <Dashboard promotions={<PublicBanners />} />
        </main>
    );
}
