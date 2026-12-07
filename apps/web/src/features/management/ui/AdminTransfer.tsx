"use client";

import { useState, type FormEvent } from "react";
import { importErrorSchema, useImportCsvMutation } from "../api/management-api";
import SellerPicker from "./SellerPicker";

function importErrorLines(error: unknown): string[] {
    const data =
        typeof error === "object" && error !== null && "data" in error
            ? error.data
            : undefined;
    const parsed = importErrorSchema.safeParse(data);
    if (!parsed.success) return [];
    const summary = Array.isArray(parsed.data.message)
        ? parsed.data.message.join(" ")
        : parsed.data.message;
    return [
        ...(summary ? [summary] : []),
        ...(parsed.data.errors ?? []).map(
            (row) => `Row ${row.row}: ${row.message}`,
        ),
    ];
}

function countLabel(count: number, singular: string, plural: string) {
    return `${count} ${count === 1 ? singular : plural}`;
}

export default function AdminTransfer({
    mode = "admin",
    showHeading = true,
}: {
    mode?: "admin" | "seller";
    // Pages that already title the section hide this heading.
    showHeading?: boolean;
}) {
    const [resource, setResource] = useState<"products" | "users">("products");
    const [message, setMessage] = useState("");
    const [details, setDetails] = useState<string[]>([]);
    const [importCsv, state] = useImportCsvMutation();
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const input = form.elements.namedItem("file");
        const file =
            input instanceof HTMLInputElement ? input.files?.[0] : undefined;
        setDetails([]);
        if (!file || file.size === 0 || file.size > 90000) {
            setMessage("Choose a CSV file no larger than 90 KB.");
            return;
        }
        const sellerId = new FormData(form).get("sellerId");
        try {
            const result = await importCsv({
                resource,
                csv: await file.text(),
                role: mode,
                sellerId:
                    resource === "products" &&
                    typeof sellerId === "string" &&
                    sellerId !== ""
                        ? sellerId
                        : undefined,
            }).unwrap();
            const parts = [
                `Imported ${result.created}.`,
                result.images
                    ? `Added ${countLabel(result.images, "image link", "image links")}.`
                    : "",
                result.createdCategories?.length
                    ? `New categories: ${result.createdCategories.join(", ")}.`
                    : "",
                result.createdBrands?.length
                    ? `New brands: ${result.createdBrands.join(", ")}.`
                    : "",
                result.specs
                    ? `Saved ${countLabel(result.specs, "specification value", "specification values")}.`
                    : "",
                result.createdSpecs?.length
                    ? `New specifications: ${result.createdSpecs.join(", ")}.`
                    : "",
            ];
            setMessage(parts.filter(Boolean).join(" "));
            setDetails(
                result.skipped?.map(
                    (row) => `Row ${row.row}: ${row.message}`,
                ) ?? [],
            );
            form.reset();
        } catch (error) {
            setMessage(
                resource === "users"
                    ? "Import failed. Some users may have been created; check the user list before retrying."
                    : "Import failed and nothing was imported. Fix the problems below, then import the file again.",
            );
            setDetails(importErrorLines(error));
        } finally {
            state.reset();
        }
    }
    return (
        <section className="my-4 space-y-5" aria-label="Import and export">
            {showHeading && <h2>Import and export</h2>}
            <div className="rounded-tile border border-store-border bg-store-surface p-5">
                <h3>Import CSV</h3>
                <p>Product columns:</p>
                <ul>
                    <li>
                        Required: name, price, stockQuantity, and category
                        (name) or categoryId.
                    </li>
                    <li>
                        Optional: brand or brandId, description,
                        discountPercent, deliveryDays, badge (bestseller or
                        low_price), image1 to image8 (http or https links).
                    </li>
                    <li>
                        Specifications: one column per attribute named spec:Name
                        or spec:Name (unit), for example spec:Storage (GB) or
                        spec:Chip. Empty cells are skipped.
                    </li>
                    <li>
                        {mode === "admin"
                            ? "Missing categories, brands and specifications are created; a specification with only numbers becomes a number field. Set the seller below, or per row with a seller (store name) or sellerId column."
                            : "Categories, brands and specifications must already exist."}
                    </li>
                </ul>
                <p>
                    Comma, semicolon and tab separated files are accepted. Each
                    file is imported completely or not at all.
                </p>
                {mode === "admin" && (
                    <p>
                        Users: name, email, password; optional isAdmin. Existing
                        emails are skipped.
                    </p>
                )}
                <form
                    className="my-4 flex flex-wrap items-end gap-3 rounded-tile bg-store-tile p-4"
                    onSubmit={(event) => void submit(event)}
                >
                    {mode === "admin" && (
                        <label>
                            Import type{" "}
                            <select
                                value={resource}
                                onChange={(event) =>
                                    setResource(
                                        event.target.value === "users"
                                            ? "users"
                                            : "products",
                                    )
                                }
                            >
                                <option value="products">Products</option>
                                <option value="users">Users</option>
                            </select>
                        </label>
                    )}{" "}
                    {mode === "admin" && resource === "products" && (
                        <SellerPicker
                            required={false}
                            emptyLabel="Use the seller column in the file"
                        />
                    )}{" "}
                    <label>
                        CSV file{" "}
                        <input
                            className="max-w-full"
                            type="file"
                            name="file"
                            accept=".csv,text/csv"
                            required
                        />
                    </label>{" "}
                    <button
                        className="border-0 bg-store-primary text-white hover:bg-store-primary-hover"
                        disabled={state.isLoading}
                    >
                        {state.isLoading ? "Importing…" : "Import"}
                    </button>
                </form>
                <output aria-live="polite" className="block">
                    {message}
                    {details.length > 0 && (
                        <ul>
                            {details.map((line) => (
                                <li key={line}>{line}</li>
                            ))}
                        </ul>
                    )}
                </output>
            </div>
            {mode === "admin" && (
                <>
                    <h3>Export</h3>
                    <p>
                        Exports contain up to 10,000 rows per resource. Keep
                        downloaded user data private.
                    </p>
                    <ul>
                        {[
                            "products",
                            "categories",
                            "users",
                            "orders",
                            "banners",
                        ].map((item) => (
                            <li key={item}>
                                {item}:{" "}
                                <a
                                    href={`/backend/admin/export/${item}?format=json`}
                                >
                                    JSON
                                </a>{" "}
                                <a
                                    href={`/backend/admin/export/${item}?format=csv`}
                                >
                                    CSV
                                </a>
                            </li>
                        ))}
                    </ul>
                </>
            )}
            <div className="rounded-tile border border-store-border bg-store-surface p-5">
                <h3>Backup</h3>
                <p>
                    {mode === "seller"
                        ? "Downloads your store profile, products, categories and image links. Image files are not included."
                        : "Downloads store data, including image links. Authentication credentials and image files are not included."}{" "}
                    This export cannot restore the database.
                </p>
                <a
                    className="inline-flex min-h-11 items-center rounded-control border border-store-border bg-store-surface px-4 font-semibold"
                    href={`/backend/${mode}/export/backup`}
                    download
                >
                    Download JSON backup
                </a>
            </div>
        </section>
    );
}
