"use client";

import Image from "next/image";
import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { ChevronRightIcon, ExternalLinkIcon } from "@/components/StoreIcons";

export type CmsSection<Id extends string> = {
    id: Id;
    label: string;
    // Short count shown next to the label, such as the number of products.
    badge?: string;
    icon?: ComponentType<SVGProps<SVGSVGElement>>;
    // Sidebar heading the section is listed under.
    group?: string;
};

type CmsShellProps<Id extends string> = {
    workspace: string;
    workspaceHint: string;
    sections: CmsSection<Id>[];
    current: Id;
    onSelect: (id: Id) => void;
    title: string;
    description?: string;
    // Main action for the page, shown at the right of the title.
    action?: ReactNode;
    footerLink?: { href: string; label: string };
    // Signed-in person shown in the top bar.
    user?: { name: string; email: string; image?: string | null };
    children: ReactNode;
};

function initials(name: string) {
    return (
        name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join("") || "?"
    );
}

function groupSections<Id extends string>(sections: CmsSection<Id>[]) {
    const groups = new Map<string, CmsSection<Id>[]>();
    for (const section of sections) {
        const name = section.group ?? "";
        groups.set(name, [...(groups.get(name) ?? []), section]);
    }
    return [...groups.entries()];
}

// Management layout: a sidebar of grouped sections, then a top bar with
// breadcrumbs and the signed-in person above the selected page. Below the
// large breakpoint the sidebar becomes a scrolling row of tabs.
export default function CmsShell<Id extends string>({
    workspace,
    workspaceHint,
    sections,
    current,
    onSelect,
    title,
    description,
    action,
    footerLink,
    user,
    children,
}: CmsShellProps<Id>) {
    const home = sections[0];
    return (
        <div className="-mx-4 -my-6 grid min-h-[calc(100dvh-8rem)] grid-rows-[auto_1fr] bg-store-tile sm:-mx-6 lg:-mx-8 lg:-my-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:grid-rows-none">
            <aside className="border-b border-store-border bg-store-surface lg:border-r lg:border-b-0">
                <div className="flex flex-col lg:sticky lg:top-28 lg:max-h-[calc(100dvh-7rem)]">
                    <div className="flex items-center gap-3 px-4 pt-4 pb-3 sm:px-6 lg:border-b lg:border-store-border lg:px-5 lg:py-5">
                        <div className="min-w-0">
                            <p className="m-0 truncate font-semibold text-store-ink">
                                {workspace}
                            </p>
                            <p className="m-0 text-xs text-store-muted">
                                {workspaceHint}
                            </p>
                        </div>
                    </div>
                    {sections.length > 1 && (
                        <nav
                            aria-label="CMS sections"
                            className="min-h-0 lg:flex-1 lg:overflow-y-auto lg:py-4"
                        >
                            <ul className="m-0 flex list-none gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] sm:px-5 lg:flex-col lg:gap-4 lg:px-3 lg:pb-0 [&::-webkit-scrollbar]:hidden">
                                {groupSections(sections).map(
                                    ([group, items]) => (
                                        <li
                                            className="contents lg:block"
                                            key={group || "sections"}
                                        >
                                            {group && (
                                                <p className="m-0 hidden px-3 pb-1.5 text-xs font-medium text-store-muted lg:block">
                                                    {group}
                                                </p>
                                            )}
                                            <ul className="contents list-none lg:m-0 lg:grid lg:gap-0.5 lg:p-0">
                                                {items.map((section) => {
                                                    const active =
                                                        section.id === current;
                                                    const Icon = section.icon;
                                                    return (
                                                        <li
                                                            className="shrink-0"
                                                            key={section.id}
                                                        >
                                                            <button
                                                                type="button"
                                                                aria-current={
                                                                    active
                                                                        ? "page"
                                                                        : undefined
                                                                }
                                                                onClick={() =>
                                                                    onSelect(
                                                                        section.id,
                                                                    )
                                                                }
                                                                className={`relative w-full justify-start gap-3 rounded-field px-3 text-sm font-medium lg:before:absolute lg:before:inset-y-2 lg:before:-left-3 lg:before:w-1 lg:before:rounded-r-full ${
                                                                    active
                                                                        ? "bg-store-primary-soft text-store-primary hover:bg-store-primary-soft lg:before:bg-store-primary"
                                                                        : "bg-transparent text-store-ink hover:bg-store-tile"
                                                                }`}
                                                            >
                                                                {Icon && (
                                                                    <Icon className="size-5 shrink-0" />
                                                                )}
                                                                <span className="flex-1 text-left">
                                                                    {
                                                                        section.label
                                                                    }
                                                                </span>
                                                                {section.badge && (
                                                                    <span
                                                                        className={`rounded-control px-1.5 text-xs tabular-nums ${active ? "bg-store-surface text-store-primary" : "bg-store-tile text-store-muted"}`}
                                                                    >
                                                                        {
                                                                            section.badge
                                                                        }
                                                                    </span>
                                                                )}
                                                            </button>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </li>
                                    ),
                                )}
                            </ul>
                        </nav>
                    )}
                    {footerLink && (
                        <p className="m-0 hidden border-t border-store-border px-5 py-4 text-sm lg:block">
                            <Link
                                className="inline-flex items-center gap-2"
                                href={footerLink.href}
                            >
                                {footerLink.label}
                                <ExternalLinkIcon className="size-4" />
                            </Link>
                        </p>
                    )}
                </div>
            </aside>
            <div className="flex min-w-0 flex-col">
                <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-store-border bg-store-surface px-4 py-2 sm:px-6 lg:px-10">
                    <nav aria-label="Breadcrumb" className="min-w-0 text-sm">
                        <ol className="m-0 flex list-none items-center gap-1.5 p-0 text-store-muted">
                            <li>
                                {home && home.id !== current ? (
                                    <button
                                        type="button"
                                        className="min-h-9 bg-transparent px-1 text-store-muted hover:bg-transparent hover:text-store-primary"
                                        onClick={() => onSelect(home.id)}
                                    >
                                        {workspaceHint}
                                    </button>
                                ) : (
                                    <span className="px-1">
                                        {workspaceHint}
                                    </span>
                                )}
                            </li>
                            <li
                                aria-hidden="true"
                                className="flex items-center"
                            >
                                <ChevronRightIcon className="size-4" />
                            </li>
                            <li
                                aria-current="page"
                                className="truncate font-medium text-store-ink"
                            >
                                {title}
                            </li>
                        </ol>
                    </nav>
                    {user && (
                        <p className="m-0 flex min-w-0 items-center gap-3">
                            <span className="hidden min-w-0 text-right sm:block">
                                <span className="block truncate text-sm font-medium">
                                    {user.name}
                                </span>
                                <span className="block truncate text-xs text-store-muted">
                                    {user.email}
                                </span>
                            </span>
                            {user.image ? (
                                <Image
                                    src={user.image}
                                    alt=""
                                    width={36}
                                    height={36}
                                    className="size-9 rounded-full object-cover"
                                    unoptimized
                                />
                            ) : (
                                <span
                                    aria-hidden="true"
                                    className="flex size-9 items-center justify-center rounded-full bg-store-primary text-sm font-semibold text-white"
                                >
                                    {initials(user.name)}
                                </span>
                            )}
                        </p>
                    )}
                </div>
                <div className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
                    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                        <div className="min-w-0">
                            <h1 className="m-0 text-[clamp(1.75rem,3vw,2.25rem)]">
                                {title}
                            </h1>
                            {description && (
                                <p className="m-0 mt-1 max-w-[65ch] text-store-muted">
                                    {description}
                                </p>
                            )}
                        </div>
                        {action}
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
