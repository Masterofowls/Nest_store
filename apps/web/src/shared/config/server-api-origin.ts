// Server components call the API directly; browsers go through /backend.
// Returns null when no usable origin is configured, so callers can fall back
// to generic content instead of failing the page.
export function serverApiOrigin(): string | null {
    const configured = process.env.API_ORIGIN;
    const origin =
        configured ??
        (process.env.NODE_ENV === "development"
            ? "http://localhost:3000"
            : undefined);
    if (origin === undefined || !URL.canParse(origin)) return null;
    const url = new URL(origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
}
