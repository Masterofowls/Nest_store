// Remote hosts the Next.js image optimizer may fetch from. Imported product
// images can point anywhere, so other hosts are served unoptimized instead of
// failing.
export const optimizedImageHosts = [
    { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/**" },
    { protocol: "https", hostname: "thumb.wikimedia.org", pathname: "/**" },
    {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
    },
] as const;

function hostMatches(pattern: string, hostname: string) {
    return pattern.startsWith("**.")
        ? hostname.endsWith(pattern.slice(2))
        : hostname === pattern;
}

export function canOptimizeImage(url: string): boolean {
    if (!URL.canParse(url)) return false;
    const { protocol, hostname, pathname } = new URL(url);
    return optimizedImageHosts.some(
        (host) =>
            protocol === `${host.protocol}:` &&
            hostMatches(host.hostname, hostname) &&
            pathname.startsWith(host.pathname.replace("**", "")),
    );
}
