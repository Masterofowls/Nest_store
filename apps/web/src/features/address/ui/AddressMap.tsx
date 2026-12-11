"use client";

import { useEffect, useRef, useState } from "react";
import type { CircleMarker, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapPoint = { lat: number; lng: number };

type AddressMapProps = {
    point: MapPoint | null;
    // Called when the buyer clicks the map; omit for a read-only map.
    onPick?: (point: MapPoint) => void;
    label: string;
    className?: string;
};

// Moscow city centre, shown until an address is chosen.
const DEFAULT_CENTER: MapPoint = { lat: 55.7558, lng: 37.6173 };
// Leaflet draws on a canvas, so the marker takes literal colours matching
// --color-store-primary and --color-store-surface.
const MARKER_STYLE = {
    radius: 10,
    color: "#1250f0",
    weight: 3,
    fillColor: "#ffffff",
    fillOpacity: 1,
};

// Leaflet touches `window`, so it is imported only in the browser.
export default function AddressMap({
    point,
    onPick,
    label,
    className,
}: AddressMapProps) {
    const container = useRef<HTMLDivElement>(null);
    const map = useRef<LeafletMap | null>(null);
    const marker = useRef<CircleMarker | null>(null);
    const pick = useRef(onPick);
    const initialPoint = useRef(point);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        pick.current = onPick;
    }, [onPick]);

    useEffect(() => {
        let cancelled = false;
        void import("leaflet")
            .then((L) => {
                if (cancelled || !container.current || map.current) return;
                const start = initialPoint.current ?? DEFAULT_CENTER;
                const instance = L.map(container.current).setView(
                    [start.lat, start.lng],
                    initialPoint.current ? 16 : 11,
                );
                L.tileLayer(
                    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
                    {
                        maxZoom: 19,
                        attribution:
                            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
                    },
                ).addTo(instance);
                instance.on("click", (event) => {
                    pick.current?.({
                        lat: event.latlng.lat,
                        lng: event.latlng.lng,
                    });
                });
                map.current = instance;
                if (initialPoint.current) {
                    marker.current = L.circleMarker(
                        [start.lat, start.lng],
                        MARKER_STYLE,
                    ).addTo(instance);
                }
            })
            .catch(() => {
                if (!cancelled) setFailed(true);
            });
        return () => {
            cancelled = true;
            map.current?.remove();
            map.current = null;
            marker.current = null;
        };
    }, []);

    useEffect(() => {
        const instance = map.current;
        if (!instance || !point) return;
        let cancelled = false;
        void import("leaflet").then((L) => {
            if (cancelled) return;
            if (marker.current) {
                marker.current.setLatLng([point.lat, point.lng]);
            } else {
                marker.current = L.circleMarker(
                    [point.lat, point.lng],
                    MARKER_STYLE,
                ).addTo(instance);
            }
            instance.setView(
                [point.lat, point.lng],
                Math.max(instance.getZoom(), 15),
            );
        });
        return () => {
            cancelled = true;
        };
    }, [point]);

    if (failed) {
        return (
            <p role="alert" className="text-store-muted">
                The map couldn't load. Type the address instead.
            </p>
        );
    }

    return (
        <div
            ref={container}
            role="application"
            aria-label={label}
            className={
                className ??
                "relative z-0 h-72 w-full overflow-hidden rounded-tile border border-store-border bg-store-tile"
            }
        />
    );
}
