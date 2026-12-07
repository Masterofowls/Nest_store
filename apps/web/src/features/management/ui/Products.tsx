"use client";

import Image from "next/image";
import { useState, type FormEvent, type ReactNode } from "react";
import {
    useGetCategoriesQuery,
    useGetProductsQuery,
} from "@/shared/api/baseApi";
import { canOptimizeImage } from "@/shared/lib/image-hosts";
import {
    useDeleteProductMutation,
    useBulkProductsMutation,
    useSaveProductMutation,
    useUploadProductImageMutation,
    type ManagedProduct,
} from "../api/management-api";
import ProductImages from "./ProductImages";
import CategoryPicker from "./CategoryPicker";
import ProductCatalogFields, {
    readAttributeValues,
    useProductAttributes,
} from "./ProductCatalogFields";
import SellerPicker from "./SellerPicker";

const pageSize = 20;
const lowStock = 5;

function StockStatus({ quantity }: { quantity: number }) {
    const [label, tone] =
        quantity === 0
            ? ["Out of stock", "bg-store-danger"]
            : quantity < lowStock
              ? ["Low stock", "bg-store-tag"]
              : ["In stock", "bg-store-border"];
    return (
        <span className="flex flex-col">
            <span className="font-medium tabular-nums">{quantity}</span>
            <span className="flex items-center gap-1.5 text-xs text-store-muted">
                <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${tone}`}
                />
                {label}
            </span>
        </span>
    );
}

function FormSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <fieldset className="m-0 min-w-0 space-y-4 rounded-tile border border-store-border bg-store-surface p-5">
            <legend className="float-left mb-1 w-full text-base font-semibold">
                {title}
            </legend>
            {children}
        </fieldset>
    );
}

function ProductSummary({ product }: { product: ManagedProduct }) {
    return (
        <span className="flex items-center gap-3">
            <span className="relative size-11 shrink-0 overflow-hidden rounded-field bg-store-tile">
                {product.imageUrl && (
                    <Image
                        src={product.imageUrl}
                        alt=""
                        fill
                        sizes="44px"
                        className="object-cover"
                        unoptimized={!canOptimizeImage(product.imageUrl)}
                    />
                )}
            </span>
            <span className="min-w-0">
                <span className="block font-medium text-store-ink">
                    {product.name}
                </span>
                {product.brand && (
                    <span className="block text-xs text-store-muted">
                        {product.brand.name}
                    </span>
                )}
            </span>
        </span>
    );
}

const fieldClass = "mt-1 block w-full";
const labelClass = "block text-sm font-medium text-store-ink";

export default function Products({
    mode,
    sellerId,
    showHeading = true,
}: {
    mode: "admin" | "seller";
    sellerId?: string;
    // Pages that already title the section hide the list heading.
    showHeading?: boolean;
}) {
    const [page, setPage] = useState(1);
    const [formOpen, setFormOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [editing, setEditing] = useState<ManagedProduct | null>(null);
    const [formKey, setFormKey] = useState(0);
    const {
        currentData: products,
        isFetching,
        isError,
        refetch,
    } = useGetProductsQuery({
        page,
        limit: pageSize,
        sellerId,
        search: search || undefined,
    });
    const [save, saveState] = useSaveProductMutation();
    const [upload, uploadState] = useUploadProductImageMutation();
    const [remove, removeState] = useDeleteProductMutation();
    const [message, setMessage] = useState("");
    const [selected, setSelected] = useState<string[]>([]);
    const [discount, setDiscount] = useState("0");
    const [bulk, bulkState] = useBulkProductsMutation();
    // The category chosen in the form decides which specifications it shows;
    // a new form (new key) starts from the edited product's category.
    const formIdentity = `${formKey}:${editing?.id ?? "new"}`;
    const [categoryChoice, setCategoryChoice] = useState({
        formIdentity,
        categoryId: "",
    });
    const formCategoryId =
        categoryChoice.formIdentity === formIdentity
            ? categoryChoice.categoryId
            : (editing?.categoryId ?? "");
    const attributeQuery = useProductAttributes(formCategoryId);
    const { data: categories } = useGetCategoriesQuery();
    const categoryNames = new Map(
        categories?.map((category) => [category.id, category.name]),
    );

    function openForm(product: ManagedProduct | null) {
        setEditing(product);
        setFormKey((key) => key + 1);
        setFormOpen(true);
        setMessage("");
    }

    function closeForm() {
        setEditing(null);
        setFormKey((key) => key + 1);
        setFormOpen(false);
    }

    async function applyBulk(action: "delete" | "discount") {
        const value = Number(discount);
        if (
            action === "discount" &&
            (discount.trim() === "" ||
                !Number.isInteger(value) ||
                value < 0 ||
                value > 100)
        ) {
            setMessage("Enter a whole discount percentage from 0 to 100.");
            return;
        }
        if (
            action === "delete" &&
            !window.confirm(
                `Delete ${selected.length} selected products? This cannot be undone.`,
            )
        )
            return;
        try {
            const result = await bulk(
                action === "delete"
                    ? { role: mode, action, ids: selected }
                    : {
                          role: mode,
                          action,
                          ids: selected,
                          discountPercent: value,
                      },
            ).unwrap();
            if (action === "delete" && editing && selected.includes(editing.id))
                closeForm();
            setSelected([]);
            setMessage(
                action === "delete"
                    ? `Deleted ${result.changed} products.`
                    : `Updated discount for ${result.changed} products.`,
            );
        } catch {
            setMessage(
                "Couldn't change the selected products. Refresh the list and try again.",
            );
        }
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        const imageInput = form.elements.namedItem("image");
        const image =
            imageInput instanceof HTMLInputElement
                ? imageInput.files?.[0]
                : undefined;
        if (
            image &&
            (image.size === 0 ||
                image.size > 5 * 1024 * 1024 ||
                !["image/jpeg", "image/png", "image/webp"].includes(image.type))
        ) {
            setMessage(
                "Choose a JPEG, PNG or WebP image no larger than 5 MiB.",
            );
            return;
        }
        const attributeValues =
            values.get("attributesReady") && attributeQuery.currentData
                ? readAttributeValues(values, attributeQuery.currentData)
                : undefined;
        if (attributeValues && "error" in attributeValues) {
            setMessage(attributeValues.error);
            return;
        }
        const variantOfProductId = String(
            values.get("variantOfProductId") ?? "",
        ).trim();
        const input = {
            name: String(values.get("name") ?? "").trim(),
            categoryId: String(values.get("categoryId") ?? ""),
            price: String(values.get("price") ?? ""),
            stockQuantity: Number(values.get("stockQuantity")),
            discountPercent: Number(values.get("discountPercent")),
            description: String(values.get("description") ?? "").trim() || null,
            brandId: values.has("brandId")
                ? String(values.get("brandId")) || null
                : undefined,
            variantOfProductId: variantOfProductId || undefined,
            attributes: attributeValues?.values,
        };
        try {
            const product = await save({
                role: mode,
                id: editing?.id,
                input,
                sellerId:
                    mode === "admin"
                        ? String(values.get("sellerId") ?? "")
                        : undefined,
            }).unwrap();
            if (image) {
                try {
                    await upload({
                        role: mode,
                        productId: product.id,
                        file: image,
                    }).unwrap();
                } catch {
                    setEditing(product);
                    setFormKey((key) => key + 1);
                    setFormOpen(true);
                    setMessage(
                        "Product saved, but the image could not be uploaded. Check the image limit and storage, then select the image and save again.",
                    );
                    return;
                }
            }
            closeForm();
            setMessage(editing ? "Product updated." : "Product created.");
        } catch {
            setMessage(
                "Couldn't save the product. Check the fields and try again.",
            );
        }
    }

    async function deleteItem(product: ManagedProduct) {
        if (!window.confirm(`Delete ${product.name}? This cannot be undone.`))
            return;
        try {
            await remove({ role: mode, id: product.id }).unwrap();
            setSelected((current) => current.filter((id) => id !== product.id));
            if (editing?.id === product.id) closeForm();
            setMessage("Product deleted.");
        } catch {
            setMessage("Couldn't delete the product. Try again.");
        }
    }

    const busy = saveState.isLoading || uploadState.isLoading;
    const status = message && (
        <output className="block text-sm" aria-live="polite">
            {message}
        </output>
    );

    if (formOpen)
        return (
            <section aria-labelledby="product-form-heading">
                <button
                    type="button"
                    className="mb-4 min-h-9 bg-transparent px-0 text-sm text-store-link hover:bg-transparent hover:underline"
                    onClick={closeForm}
                >
                    Back to products
                </button>
                <h2 id="product-form-heading">
                    {editing ? "Edit product" : "Add product"}
                </h2>
                {editing && (
                    <p className="mt-1 text-sm break-all text-store-muted">
                        Product ID: {editing.id}
                    </p>
                )}
                <form
                    className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]"
                    key={formKey}
                    onSubmit={(event) => void submit(event)}
                >
                    <div className="min-w-0 space-y-5">
                        <FormSection title="Details">
                            <label className={labelClass}>
                                Name
                                <input
                                    className={fieldClass}
                                    name="name"
                                    required
                                    maxLength={200}
                                    defaultValue={editing?.name}
                                />
                            </label>
                            <label className={labelClass}>
                                Description
                                <textarea
                                    className={`${fieldClass} min-h-32`}
                                    name="description"
                                    maxLength={5000}
                                    defaultValue={editing?.description ?? ""}
                                />
                            </label>
                        </FormSection>
                        <FormSection title="Brand and specifications">
                            <ProductCatalogFields
                                productId={editing?.id}
                                initialBrandId={editing?.brand?.id}
                                attributes={attributeQuery.currentData}
                                isAttributeError={attributeQuery.isError}
                                onRetryAttributes={() =>
                                    void attributeQuery.refetch()
                                }
                            />
                        </FormSection>
                    </div>
                    <div className="min-w-0 space-y-5">
                        <FormSection title="Category">
                            <CategoryPicker
                                initialId={editing?.categoryId}
                                onChange={(categoryId) =>
                                    setCategoryChoice({
                                        formIdentity,
                                        categoryId,
                                    })
                                }
                            />
                            {mode === "admin" && !editing && <SellerPicker />}
                            {editing && (
                                <p className="text-sm text-store-muted">
                                    The seller cannot be changed.
                                </p>
                            )}
                        </FormSection>
                        <FormSection title="Price and stock">
                            <label className={labelClass}>
                                Price
                                <input
                                    className={fieldClass}
                                    name="price"
                                    required
                                    inputMode="decimal"
                                    pattern="(?:0|[1-9][0-9]{0,7})(?:\.[0-9]{1,2})?"
                                    defaultValue={editing?.price ?? "0.00"}
                                />
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                                <label className={labelClass}>
                                    Stock
                                    <input
                                        className={fieldClass}
                                        name="stockQuantity"
                                        type="number"
                                        min="0"
                                        max="2147483647"
                                        required
                                        defaultValue={
                                            editing?.stockQuantity ?? 0
                                        }
                                    />
                                </label>
                                <label className={labelClass}>
                                    Discount (%)
                                    <input
                                        className={fieldClass}
                                        name="discountPercent"
                                        type="number"
                                        min="0"
                                        max="100"
                                        required
                                        defaultValue={
                                            editing?.discountPercent ?? 0
                                        }
                                    />
                                </label>
                            </div>
                        </FormSection>
                        <FormSection title="Image">
                            <label className={labelClass}>
                                Product image (JPEG, PNG or WebP, up to 5 MiB)
                                <input
                                    className={`${fieldClass} text-sm`}
                                    name="image"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                />
                            </label>
                        </FormSection>
                    </div>
                    <div className="sticky bottom-20 z-10 flex flex-wrap items-center gap-3 rounded-tile border border-store-border bg-store-glass p-3 backdrop-blur-xl sm:bottom-4 lg:col-span-2">
                        <button
                            type="submit"
                            className="border-0 bg-store-primary text-white hover:bg-store-primary-hover"
                            disabled={busy}
                        >
                            {busy ? "Saving…" : "Save product"}
                        </button>
                        <button type="button" onClick={closeForm}>
                            {editing ? "Cancel editing" : "Cancel"}
                        </button>
                        {status}
                    </div>
                </form>
                {editing && (
                    <div className="mt-5 rounded-tile border border-store-border bg-store-surface p-5">
                        <ProductImages productId={editing.id} mode={mode} />
                    </div>
                )}
            </section>
        );

    function toggleProduct(id: string, checked: boolean) {
        setSelected((current) =>
            checked ? [...current, id] : current.filter((item) => item !== id),
        );
    }

    return (
        <section
            aria-labelledby={showHeading ? "products-heading" : undefined}
            aria-label={showHeading ? undefined : "Products"}
        >
            {showHeading && <h2 id="products-heading">Products</h2>}
            <div className="overflow-hidden rounded-tile border border-store-border bg-store-surface">
                <div className="flex flex-wrap items-end justify-between gap-3 border-b border-store-border p-4">
                    <label className="block min-w-0 flex-1 text-sm font-medium sm:max-w-xs">
                        Search products
                        <input
                            className={fieldClass}
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                                setSelected([]);
                            }}
                        />
                    </label>
                    <button
                        type="button"
                        className="border-0 bg-store-primary text-white hover:bg-store-primary-hover"
                        onClick={() => openForm(null)}
                    >
                        Add product
                    </button>
                </div>
                {products && products.length > 0 && (
                    <fieldset className="m-0 flex flex-wrap items-end gap-3 border-0 border-b border-store-border bg-store-tile/60 px-4 py-3 text-sm">
                        <legend className="sr-only">
                            Bulk product actions
                        </legend>
                        <p className="min-h-11 content-center font-medium tabular-nums">
                            {selected.length} selected on this page
                        </p>
                        <button
                            type="button"
                            className="text-sm"
                            onClick={() =>
                                setSelected(
                                    products.map((product) => product.id),
                                )
                            }
                        >
                            Select all on this page
                        </button>
                        <button
                            type="button"
                            className="text-sm"
                            onClick={() => setSelected([])}
                            disabled={selected.length === 0}
                        >
                            Clear selection
                        </button>
                        {selected.length > 0 && (
                            <span className="flex flex-wrap items-end gap-2 lg:ml-auto">
                                <label className="text-xs text-store-muted">
                                    Discount (%) for selected
                                    <input
                                        className="mt-1 block w-28"
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="1"
                                        value={discount}
                                        onChange={(event) =>
                                            setDiscount(event.target.value)
                                        }
                                    />
                                </label>
                                <button
                                    className="text-sm"
                                    type="button"
                                    disabled={
                                        selected.length === 0 ||
                                        bulkState.isLoading
                                    }
                                    onClick={() => void applyBulk("discount")}
                                >
                                    Apply discount
                                </button>
                                <button
                                    className="text-sm text-store-danger"
                                    type="button"
                                    disabled={
                                        selected.length === 0 ||
                                        bulkState.isLoading
                                    }
                                    onClick={() => void applyBulk("delete")}
                                >
                                    Delete selected
                                </button>
                            </span>
                        )}
                    </fieldset>
                )}
                {status && (
                    <div className="border-b border-store-border px-4 py-3">
                        {status}
                    </div>
                )}
                {isError && (
                    <p role="alert" className="px-4 py-6">
                        Couldn't load products.{" "}
                        <button onClick={() => void refetch()}>Retry</button>
                    </p>
                )}
                {isFetching && !products && (
                    <output className="block px-4 py-6 text-store-muted">
                        Loading products…
                    </output>
                )}
                {products?.length === 0 && !isFetching && (
                    <div className="px-4 py-12 text-center">
                        <p className="font-medium">No products found.</p>
                        <p className="text-sm text-store-muted">
                            {search
                                ? "Try another name or clear the search."
                                : "Add a product to start selling."}
                        </p>
                    </div>
                )}
                {products && products.length > 0 && (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
                            <thead className="text-xs text-store-muted">
                                <tr className="border-b border-store-border">
                                    <th scope="col" className="w-12 px-4 py-2">
                                        <span className="sr-only">
                                            Selected
                                        </span>
                                    </th>
                                    <th
                                        scope="col"
                                        className="py-2 pr-4 font-medium"
                                    >
                                        Product
                                    </th>
                                    <th
                                        scope="col"
                                        className="py-2 pr-4 font-medium"
                                    >
                                        Category
                                    </th>
                                    <th
                                        scope="col"
                                        className="py-2 pr-4 text-right font-medium"
                                    >
                                        Price
                                    </th>
                                    <th
                                        scope="col"
                                        className="py-2 pr-4 font-medium"
                                    >
                                        Stock
                                    </th>
                                    <th scope="col" className="py-2 pr-4">
                                        <span className="sr-only">Actions</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody
                                className={
                                    isFetching ? "opacity-60" : undefined
                                }
                            >
                                {products.map((product) => {
                                    const isSelected = selected.includes(
                                        product.id,
                                    );
                                    return (
                                        <tr
                                            key={product.id}
                                            className={`border-b border-store-border last:border-b-0 ${isSelected ? "bg-store-primary-soft/60" : "hover:bg-store-tile/60"}`}
                                        >
                                            <td className="px-4 py-3">
                                                <input
                                                    type="checkbox"
                                                    aria-label={`Select ${product.name}`}
                                                    checked={isSelected}
                                                    onChange={(event) =>
                                                        toggleProduct(
                                                            product.id,
                                                            event.target
                                                                .checked,
                                                        )
                                                    }
                                                />
                                            </td>
                                            <td className="py-3 pr-4">
                                                <ProductSummary
                                                    product={product}
                                                />
                                            </td>
                                            <td className="py-3 pr-4 text-store-muted">
                                                {categoryNames.get(
                                                    product.categoryId,
                                                ) ?? "Unknown"}
                                            </td>
                                            <td className="py-3 pr-4 text-right tabular-nums">
                                                <span className="block font-medium">
                                                    {product.price}
                                                </span>
                                                {product.discountPercent >
                                                    0 && (
                                                    <span className="block text-xs text-store-sale">
                                                        {`−${product.discountPercent}%`}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 pr-4">
                                                <StockStatus
                                                    quantity={
                                                        product.stockQuantity
                                                    }
                                                />
                                            </td>
                                            <td className="py-3 pr-4 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    className="text-sm"
                                                    onClick={() =>
                                                        openForm(product)
                                                    }
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    className="ml-1 bg-transparent text-sm text-store-danger hover:bg-store-tile"
                                                    type="button"
                                                    disabled={
                                                        removeState.isLoading
                                                    }
                                                    onClick={() =>
                                                        void deleteItem(product)
                                                    }
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
                <nav
                    aria-label="Product pages"
                    className="flex flex-wrap items-center justify-between gap-2 border-t border-store-border px-4 py-3 text-sm"
                >
                    <span className="text-store-muted">Page {page}</span>
                    <span className="flex gap-2">
                        <button
                            type="button"
                            className="text-sm"
                            disabled={page === 1 || isFetching}
                            onClick={() => {
                                setSelected([]);
                                setPage(page - 1);
                            }}
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            className="text-sm"
                            disabled={
                                isFetching ||
                                !products ||
                                products.length < pageSize
                            }
                            onClick={() => {
                                setSelected([]);
                                setPage(page + 1);
                            }}
                        >
                            Next
                        </button>
                    </span>
                </nav>
            </div>
        </section>
    );
}
