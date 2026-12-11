"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { Category } from "@/entities/category/model/category.schema";
import { useGetCategoriesQuery } from "@/shared/api/baseApi";
import { ChevronRightIcon, GridIcon } from "./StoreIcons";

export function groupCategories(categories: Category[] = []) {
    const topLevel = categories.filter((category) => !category.parentId);
    return topLevel.map((parent) => ({
        ...parent,
        children: categories.filter((child) => child.parentId === parent.id),
    }));
}

export function categoryHref(categoryId: string) {
    return `/catalog?category=${encodeURIComponent(categoryId)}`;
}

export default function CatalogMenu() {
    const [isOpen, setIsOpen] = useState(false);
    const panelId = useId();
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const {
        data: categories,
        isLoading,
        isError,
        refetch,
    } = useGetCategoriesQuery(undefined, { skip: !isOpen });
    const groups = groupCategories(categories);
    const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
    const activeGroup =
        groups.find((group) => group.id === activeGroupId) ?? groups[0];

    useEffect(() => {
        if (!isOpen) return;
        function handlePointerDown(event: PointerEvent) {
            if (!containerRef.current?.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
                buttonRef.current?.focus();
            }
        }
        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    function close() {
        setIsOpen(false);
    }

    return (
        <div ref={containerRef} className="contents">
            <button
                ref={buttonRef}
                className="min-h-11 shrink-0 gap-2 rounded-control border-0 bg-store-primary px-4 text-sm font-semibold text-white hover:bg-store-primary-hover"
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setIsOpen((open) => !open)}
            >
                <GridIcon className="size-5" />
                <span className="sr-only sm:not-sr-only">Catalog</span>
            </button>
            <div
                id={panelId}
                hidden={!isOpen}
                className="absolute inset-x-0 top-full z-40 border-b border-store-border bg-store-surface shadow-popover"
            >
                <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-8">
                    {isLoading && (
                        <output className="block">Loading categories…</output>
                    )}
                    {isError && (
                        <p role="alert">
                            Couldn't load categories.{" "}
                            <button
                                type="button"
                                onClick={() => void refetch()}
                            >
                                Retry
                            </button>
                        </p>
                    )}
                    {!isLoading && !isError && (
                        // Departments on the left; pointing at or focusing one
                        // shows its subcategories on the right.
                        <div className="grid max-h-[70dvh] gap-4 overflow-y-auto md:grid-cols-[16rem_1fr] md:overflow-visible">
                            <ul className="flex flex-col md:max-h-[70dvh] md:overflow-y-auto">
                                <li>
                                    <Link
                                        className="flex min-h-11 items-center rounded-field px-3 font-semibold text-store-ink hover:bg-store-tile hover:text-store-ink"
                                        href="/catalog"
                                        onClick={close}
                                    >
                                        All products
                                    </Link>
                                </li>
                                {groups.map((group) => {
                                    const isActive =
                                        group.id === activeGroup?.id;
                                    return (
                                        <li key={group.id}>
                                            <Link
                                                className={`flex min-h-11 items-center justify-between gap-2 rounded-field px-3 text-sm font-medium hover:text-store-primary ${isActive ? "bg-store-tile text-store-primary" : "text-store-ink"}`}
                                                href={categoryHref(group.id)}
                                                onClick={close}
                                                onPointerEnter={() =>
                                                    setActiveGroupId(group.id)
                                                }
                                                onFocus={() =>
                                                    setActiveGroupId(group.id)
                                                }
                                            >
                                                {group.name}
                                                {group.children.length > 0 && (
                                                    <ChevronRightIcon className="hidden size-4 shrink-0 md:block" />
                                                )}
                                            </Link>
                                            {group.children.length > 0 && (
                                                <ul className="mb-2 pl-6 md:hidden">
                                                    {group.children.map(
                                                        (child) => (
                                                            <li key={child.id}>
                                                                <Link
                                                                    className="inline-flex min-h-11 items-center text-sm text-store-muted hover:text-store-primary"
                                                                    href={categoryHref(
                                                                        child.id,
                                                                    )}
                                                                    onClick={
                                                                        close
                                                                    }
                                                                >
                                                                    {child.name}
                                                                </Link>
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                            {activeGroup && (
                                <section
                                    aria-label={`${activeGroup.name} subcategories`}
                                    className="hidden md:block"
                                >
                                    <h2 className="mb-3 text-2xl">
                                        <Link
                                            className="text-store-ink hover:text-store-primary"
                                            href={categoryHref(activeGroup.id)}
                                            onClick={close}
                                        >
                                            {activeGroup.name}
                                        </Link>
                                    </h2>
                                    {activeGroup.children.length > 0 ? (
                                        <ul className="grid grid-cols-2 gap-x-6 lg:grid-cols-3">
                                            {activeGroup.children.map(
                                                (child) => (
                                                    <li key={child.id}>
                                                        <Link
                                                            className="inline-flex min-h-9 items-center text-sm text-store-ink hover:text-store-primary"
                                                            href={categoryHref(
                                                                child.id,
                                                            )}
                                                            onClick={close}
                                                        >
                                                            {child.name}
                                                        </Link>
                                                    </li>
                                                ),
                                            )}
                                        </ul>
                                    ) : (
                                        <p className="text-sm text-store-muted">
                                            No subcategories. Open{" "}
                                            {activeGroup.name} to see all its
                                            products.
                                        </p>
                                    )}
                                </section>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
