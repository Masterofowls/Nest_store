import { z } from "zod";

// OpenStreetMap Nominatim: free, keyless, limited to light interactive use.
const NOMINATIM = "https://nominatim.openstreetmap.org";
const TIMEOUT_MS = 8000;

const placeSchema = z.object({
    lat: z.string(),
    lon: z.string(),
    display_name: z.string(),
});

export type GeocodedPlace = { address: string; lat: number; lng: number };

function toPlace(value: z.infer<typeof placeSchema>): GeocodedPlace | null {
    const lat = Number(value.lat);
    const lng = Number(value.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { address: value.display_name.slice(0, 300), lat, lng };
}

async function fetchJson(url: URL, signal?: AbortSignal): Promise<unknown> {
    const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: signal
            ? AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)])
            : AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
        throw new Error(`Address lookup failed with HTTP ${response.status}`);
    }
    return response.json();
}

export async function searchAddress(
    query: string,
    signal?: AbortSignal,
): Promise<GeocodedPlace[]> {
    const url = new URL("/search", NOMINATIM);
    url.search = new URLSearchParams({
        format: "jsonv2",
        q: query.trim().slice(0, 200),
        limit: "5",
        "accept-language": "ru,en",
    }).toString();
    const parsed = z.array(placeSchema).safeParse(await fetchJson(url, signal));
    if (!parsed.success) return [];
    return parsed.data
        .map(toPlace)
        .filter((place): place is GeocodedPlace => place !== null);
}

export async function reverseGeocode(
    lat: number,
    lng: number,
    signal?: AbortSignal,
): Promise<GeocodedPlace | null> {
    const url = new URL("/reverse", NOMINATIM);
    url.search = new URLSearchParams({
        format: "jsonv2",
        lat: lat.toFixed(6),
        lon: lng.toFixed(6),
        "accept-language": "ru,en",
    }).toString();
    const parsed = placeSchema.safeParse(await fetchJson(url, signal));
    return parsed.success ? toPlace(parsed.data) : null;
}
