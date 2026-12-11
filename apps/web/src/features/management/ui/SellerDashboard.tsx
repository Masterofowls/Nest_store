"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
    useGetCurrentUserQuery,
    useGetProductsQuery,
} from "@/shared/api/baseApi";
import {
    useOwnSellerQuery,
    useSaveSellerMutation,
} from "../api/management-api";
import Products from "./Products";
import AdminTransfer from "./AdminTransfer";
import CmsShell, { type CmsSection } from "./cms/CmsShell";
import {
    BoxIcon,
    ExternalLinkIcon,
    GridIcon,
    StoreIcon,
    TransferIcon,
} from "@/components/StoreIcons";

type Section = "overview" | "products" | "store" | "transfer";

const sectionTitles: Record<Section, string> = {
    overview: "Overview",
    products: "Products",
    store: "Store profile",
    transfer: "Import and export",
};

const sectionDescriptions: Record<Section, string> = {
    overview: "Stock levels across your products.",
    products: "Add, edit and discount the products buyers see.",
    store: "The name and description on your public store page.",
    transfer: "Move products in and out of your store with CSV files.",
};

// The overview reads the first page of the seller's products; the API caps a
// page at 100, so larger stores see "100+" and figures for those 100.
const overviewLimit = 100;
const lowStock = 5;

function useSellerProductSummary(sellerId: string | undefined) {
    const query = useGetProductsQuery(
        { sellerId, page: 1, limit: overviewLimit },
        { skip: !sellerId },
    );
    const products = query.data ?? [];
    const capped = products.length === overviewLimit;
    return {
        query,
        products,
        capped,
        countLabel: query.data
            ? `${products.length}${capped ? "+" : ""}`
            : undefined,
    };
}

function Overview({
    sellerId,
    onOpen,
}: {
    sellerId: string;
    onOpen: (section: Section) => void;
}) {
    const { query, products, capped, countLabel } =
        useSellerProductSummary(sellerId);
    if (query.isLoading)
        return <output className="text-store-muted">Loading overview…</output>;
    if (query.isError)
        return (
            <p role="alert">
                Couldn't load the overview.{" "}
                <button onClick={() => void query.refetch()}>Retry</button>
            </p>
        );
    const outOfStock = products.filter((item) => item.stockQuantity === 0);
    const attention = products
        .filter((item) => item.stockQuantity < lowStock)
        .sort((a, b) => a.stockQuantity - b.stockQuantity)
        .slice(0, 8);
    const figures = [
        { label: "Products", value: countLabel ?? "0" },
        {
            label: "Out of stock",
            value: String(outOfStock.length),
        },
        {
            label: `Low stock (under ${lowStock})`,
            value: String(
                products.filter(
                    (item) =>
                        item.stockQuantity > 0 && item.stockQuantity < lowStock,
                ).length,
            ),
        },
        {
            label: "On discount",
            value: String(
                products.filter((item) => item.discountPercent > 0).length,
            ),
        },
    ];
    return (
        <div className="space-y-5">
            <dl className="m-0 grid grid-cols-2 gap-px overflow-hidden rounded-tile border border-store-border bg-store-border sm:grid-cols-4">
                {figures.map(({ label, value }) => (
                    <div className="bg-store-surface p-5" key={label}>
                        <dt className="text-sm text-store-muted">{label}</dt>
                        <dd className="m-0 mt-2 text-2xl font-semibold tabular-nums">
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>
            {capped && (
                <p className="text-sm text-store-muted">
                    Figures cover your first {overviewLimit} products.
                </p>
            )}
            <section
                aria-labelledby="attention-heading"
                className="rounded-tile border border-store-border bg-store-surface"
            >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-store-border p-4">
                    <h2 id="attention-heading" className="text-lg">
                        Running low
                    </h2>
                    <button
                        type="button"
                        className="text-sm"
                        onClick={() => onOpen("products")}
                    >
                        Manage products
                    </button>
                </div>
                {attention.length === 0 ? (
                    <p className="p-4 text-sm text-store-muted">
                        {products.length === 0
                            ? "You have no products yet. Add one from Products."
                            : `Every product has at least ${lowStock} in stock.`}
                    </p>
                ) : (
                    <ul>
                        {attention.map((item) => (
                            <li
                                className="flex items-center justify-between gap-4 border-b border-store-border px-4 py-3 text-sm last:border-b-0"
                                key={item.id}
                            >
                                <span className="min-w-0 truncate">
                                    {item.name}
                                </span>
                                <span
                                    className={`shrink-0 tabular-nums ${item.stockQuantity === 0 ? "font-semibold text-store-danger" : "text-store-ink"}`}
                                >
                                    {item.stockQuantity === 0
                                        ? "Out of stock"
                                        : `${item.stockQuantity} left`}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}

export default function SellerDashboard() {
    const session = useGetCurrentUserQuery();
    const seller = useOwnSellerQuery(undefined, { skip: !session.data });
    const [save, state] = useSaveSellerMutation();
    const [message, setMessage] = useState("");
    const [section, setSection] = useState<Section>("overview");
    const summary = useSellerProductSummary(seller.data?.id);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        try {
            await save({
                exists: Boolean(seller.data),
                storeName: String(values.get("storeName") ?? "").trim(),
                description:
                    String(values.get("description") ?? "").trim() || null,
            }).unwrap();
            setMessage("Store profile saved.");
            // A new store stays on this page so the confirmation is visible.
            setSection("store");
        } catch {
            setMessage(
                "Couldn't save the store profile. Check the name and try again.",
            );
        }
    }

    if (session.isLoading)
        return (
            <main>
                <h1>Seller CMS</h1>
                <output>Checking your session…</output>
            </main>
        );
    if (session.isError)
        return (
            <main>
                <h1>Seller CMS</h1>
                <p role="alert">
                    Couldn't check your session.{" "}
                    <button onClick={() => void session.refetch()}>
                        Retry
                    </button>
                </p>
            </main>
        );
    if (!session.data)
        return (
            <main>
                <h1>Seller CMS</h1>
                <p>
                    <Link href="/login">Sign in</Link> to manage your store.
                </p>
            </main>
        );
    if (seller.isLoading || seller.isError || !seller.isSuccess)
        return (
            <main>
                <h1>Seller CMS</h1>
                {seller.isError ? (
                    <p role="alert">
                        Couldn't load your store.{" "}
                        <button onClick={() => void seller.refetch()}>
                            Retry
                        </button>
                    </p>
                ) : (
                    <output>Loading your store…</output>
                )}
            </main>
        );

    const store = seller.data;
    const sections: CmsSection<Section>[] = store
        ? [
              {
                  id: "overview",
                  label: sectionTitles.overview,
                  icon: GridIcon,
                  group: "Dashboard",
              },
              {
                  id: "products",
                  label: sectionTitles.products,
                  badge: summary.countLabel,
                  icon: BoxIcon,
                  group: "Catalog",
              },
              {
                  id: "transfer",
                  label: sectionTitles.transfer,
                  icon: TransferIcon,
                  group: "Catalog",
              },
              {
                  id: "store",
                  label: sectionTitles.store,
                  icon: StoreIcon,
                  group: "Settings",
              },
          ]
        : [{ id: "store", label: "Create your store", icon: StoreIcon }];
    const current: Section = store ? section : "store";

    const profileForm = (
        <section
            aria-label={store ? "Store profile" : "Create your store"}
            className="max-w-2xl rounded-tile border border-store-border bg-store-surface p-5"
        >
            <p className="text-sm text-store-muted">
                {store
                    ? "Buyers see this name and description on your store page."
                    : "Name your store to start adding products. You can keep shopping as a buyer."}
            </p>
            <form
                className="mt-5 space-y-4"
                key={store?.id ?? "new"}
                onSubmit={(event) => void submit(event)}
            >
                <label className="block text-sm font-medium">
                    Store name
                    <input
                        className="mt-1 block w-full"
                        name="storeName"
                        required
                        maxLength={200}
                        defaultValue={store?.storeName}
                    />
                </label>
                <label className="block text-sm font-medium">
                    Description
                    <textarea
                        className="mt-1 block min-h-32 w-full"
                        name="description"
                        maxLength={5000}
                        defaultValue={store?.description ?? ""}
                    />
                </label>
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        className="border-0 bg-store-primary text-white hover:bg-store-primary-hover"
                        disabled={state.isLoading}
                    >
                        {state.isLoading ? "Saving…" : "Save store"}
                    </button>
                    {message && (
                        <output className="text-sm" aria-live="polite">
                            {message}
                        </output>
                    )}
                </div>
            </form>
        </section>
    );

    return (
        <main>
            <CmsShell
                workspace={store?.storeName ?? "New store"}
                workspaceHint="Seller CMS"
                sections={sections}
                current={current}
                onSelect={setSection}
                title={store ? sectionTitles[current] : "Create your store"}
                description={store ? sectionDescriptions[current] : undefined}
                user={{
                    name: session.data.name,
                    email: session.data.email,
                    image: session.data.image,
                }}
                action={
                    store && current === "overview" ? (
                        <Link
                            className="inline-flex min-h-11 items-center gap-2 rounded-control border border-store-border bg-store-surface px-4 font-medium"
                            href={`/sellers/${store.id}`}
                        >
                            Open store page
                            <ExternalLinkIcon className="size-4" />
                        </Link>
                    ) : undefined
                }
                footerLink={
                    store
                        ? {
                              href: `/sellers/${store.id}`,
                              label: "View your store page",
                          }
                        : undefined
                }
            >
                {current === "overview" && store && (
                    <Overview sellerId={store.id} onOpen={setSection} />
                )}
                {current === "products" && store && (
                    <Products
                        mode="seller"
                        sellerId={store.id}
                        showHeading={false}
                    />
                )}
                {current === "store" && profileForm}
                {current === "transfer" && store && (
                    <AdminTransfer mode="seller" showHeading={false} />
                )}
            </CmsShell>
        </main>
    );
}
