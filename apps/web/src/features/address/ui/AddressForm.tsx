"use client";

import type { KeyboardEvent } from "react";
import { useCallback, useId, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { addressInputSchema } from "@/entities/address/model/address.schema";
import type { DeliveryAddress } from "@/entities/address/model/address.schema";
import { useCreateAddressMutation } from "@/shared/api/baseApi";
import {
    reverseGeocode,
    searchAddress,
    type GeocodedPlace,
} from "../lib/geocode";
import type { MapPoint } from "./AddressMap";

const AddressMap = dynamic(() => import("./AddressMap"), {
    ssr: false,
    loading: () => (
        <div className="h-72 w-full animate-pulse rounded-tile bg-store-tile" />
    ),
});

type AddressFormProps = {
    onSaved?: (address: DeliveryAddress) => void;
    onCancel?: () => void;
};

export default function AddressForm({ onSaved, onCancel }: AddressFormProps) {
    const formId = useId();
    const [createAddress, createState] = useCreateAddressMutation();
    const [label, setLabel] = useState("Home");
    const [address, setAddress] = useState("");
    const [point, setPoint] = useState<MapPoint | null>(null);
    const [isDefault, setIsDefault] = useState(false);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<GeocodedPlace[]>([]);
    const [lookup, setLookup] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const lookupAbort = useRef<AbortController | null>(null);

    function startLookup() {
        lookupAbort.current?.abort();
        const controller = new AbortController();
        lookupAbort.current = controller;
        return controller.signal;
    }

    async function handleSearch() {
        if (query.trim().length < 3) {
            setLookup("Type at least 3 characters to search.");
            return;
        }
        setLookup("Searching…");
        try {
            const places = await searchAddress(query, startLookup());
            setResults(places);
            setLookup(
                places.length
                    ? `${places.length} matches. Choose one or click the map.`
                    : "Nothing found. Try a street and house number, or click the map.",
            );
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError")
                return;
            setLookup("Address search is unavailable. Click the map instead.");
        }
    }

    function choosePlace(place: GeocodedPlace) {
        setPoint({ lat: place.lat, lng: place.lng });
        setAddress(place.address);
        setResults([]);
        setLookup("Address selected. Adjust it on the map if needed.");
    }

    const handlePick = useCallback(async (picked: MapPoint) => {
        setPoint(picked);
        setLookup("Looking up the address…");
        lookupAbort.current?.abort();
        const controller = new AbortController();
        lookupAbort.current = controller;
        try {
            const place = await reverseGeocode(
                picked.lat,
                picked.lng,
                controller.signal,
            );
            if (place) {
                setAddress(place.address);
                setLookup("Address filled from the map. Edit it if needed.");
            } else {
                setLookup("No address here. Type it in the address field.");
            }
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError")
                return;
            setLookup("Couldn't look up this point. Type the address instead.");
        }
    }, []);

    // A group rather than a <form>: checkout renders it inside its own form.
    async function handleSave() {
        const result = addressInputSchema.safeParse({
            label,
            address,
            lat: point?.lat ?? Number.NaN,
            lng: point?.lng ?? Number.NaN,
            isDefault,
        });
        if (!result.success) {
            const next: Record<string, string> = {};
            for (const issue of result.error.issues) {
                const key = String(issue.path[0]);
                next[key === "lng" ? "lat" : key] ??=
                    key === "lat" || key === "lng"
                        ? "Choose the point on the map."
                        : issue.message;
            }
            setErrors(next);
            return;
        }
        setErrors({});
        try {
            const saved = await createAddress(result.data).unwrap();
            onSaved?.(saved);
        } catch {
            setErrors({
                form: "Couldn't save the address. You can keep up to 10; remove one and try again.",
            });
        }
    }

    const field = (name: string) => `${formId}-${name}`;

    // Enter searches from the search box and saves from the name field;
    // this group sits inside the checkout form and must not submit it.
    function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key !== "Enter") return;
        event.preventDefault();
        void handleSearch();
    }

    function handleSaveKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key !== "Enter") return;
        event.preventDefault();
        void handleSave();
    }

    return (
        <fieldset className="m-0 grid min-w-0 gap-4 rounded-panel border border-store-border p-4 sm:p-6">
            <legend className="px-1 text-lg font-semibold">
                New delivery address
            </legend>
            <div className="grid gap-2">
                <label className="font-medium" htmlFor={field("search")}>
                    Find on the map
                </label>
                <div className="flex gap-2">
                    <input
                        id={field("search")}
                        className="min-w-0 flex-1"
                        type="search"
                        onKeyDown={handleSearchKeyDown}
                        value={query}
                        autoComplete="street-address"
                        onChange={(event) => setQuery(event.target.value)}
                    />
                    <button type="button" onClick={() => void handleSearch()}>
                        Search
                    </button>
                </div>
                {results.length > 0 && (
                    <ul
                        className="grid gap-1 rounded-tile bg-store-tile p-1"
                        aria-label="Matching addresses"
                    >
                        {results.map((place) => (
                            <li key={`${place.lat},${place.lng}`}>
                                <button
                                    type="button"
                                    className="w-full border-0 bg-transparent text-left hover:bg-store-tile-hover"
                                    onClick={() => choosePlace(place)}
                                >
                                    {place.address}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            <AddressMap
                point={point}
                onPick={(picked) => void handlePick(picked)}
                label="Delivery map. Click to place the delivery point."
            />
            <p aria-live="polite" className="min-h-6 text-sm text-store-muted">
                {lookup}
            </p>
            {errors.lat && (
                <p role="alert" className="text-store-danger">
                    {errors.lat}
                </p>
            )}
            <div className="grid gap-2">
                <label className="font-medium" htmlFor={field("address")}>
                    Address
                </label>
                <textarea
                    id={field("address")}
                    rows={2}
                    maxLength={300}
                    required
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    aria-describedby={
                        errors.address ? field("address-error") : undefined
                    }
                />
                {errors.address && (
                    <p
                        id={field("address-error")}
                        role="alert"
                        className="text-store-danger"
                    >
                        {errors.address}
                    </p>
                )}
            </div>
            <div className="grid gap-2">
                <label className="font-medium" htmlFor={field("label")}>
                    Name
                </label>
                <input
                    id={field("label")}
                    onKeyDown={handleSaveKeyDown}
                    maxLength={60}
                    required
                    value={label}
                    onChange={(event) => setLabel(event.target.value)}
                    aria-describedby={
                        errors.label ? field("label-error") : undefined
                    }
                />
                {errors.label && (
                    <p
                        id={field("label-error")}
                        role="alert"
                        className="text-store-danger"
                    >
                        {errors.label}
                    </p>
                )}
            </div>
            <label className="flex items-center gap-2">
                <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(event) => setIsDefault(event.target.checked)}
                />
                Use as my default address
            </label>
            {errors.form && (
                <p role="alert" className="text-store-danger">
                    {errors.form}
                </p>
            )}
            <div className="flex flex-wrap gap-3">
                <button
                    type="button"
                    className="border-0 bg-store-primary text-white hover:bg-store-primary-hover"
                    disabled={createState.isLoading}
                    onClick={() => void handleSave()}
                >
                    {createState.isLoading ? "Saving…" : "Save address"}
                </button>
                {onCancel && (
                    <button type="button" onClick={onCancel}>
                        Cancel
                    </button>
                )}
            </div>
        </fieldset>
    );
}
