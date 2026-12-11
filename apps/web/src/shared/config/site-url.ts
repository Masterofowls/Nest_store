// Absolute origin used for canonical links, the sitemap and social cards.
// NEXT_PUBLIC_SITE_URL wins; Vercel provides the production host otherwise.
export function siteUrl(): URL {
    const candidates = [
        process.env.NEXT_PUBLIC_SITE_URL,
        process.env.VERCEL_PROJECT_PRODUCTION_URL &&
            `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
    ];
    for (const candidate of candidates) {
        if (!candidate || !URL.canParse(candidate)) continue;
        const url = new URL(candidate);
        if (url.protocol === "http:" || url.protocol === "https:") {
            return new URL(url.origin);
        }
    }
    return new URL("http://localhost:3000");
}
