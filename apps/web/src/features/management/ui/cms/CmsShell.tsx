"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export type CmsSection<Id extends string> = {
    id: Id;
    label: string;
    // Short count shown next to the label, such as the number of products.
    badge?: string;
};

type CmsShellProps<Id extends string> = {
    workspace: string;
    workspaceHint: string;
    sections: CmsSection<Id>[];
    current: Id;
    onSelect: (id: Id) => void;
    title: string;
    // Main action for the page, shown at the right of the title.
    action?: ReactNode;
    footerLink?: { href: string; label: string };
    children: ReactNode;
};

// Two-pane management layout: a sidebar of sections and the selected page.
// Below the large breakpoint the sidebar becomes a scrolling row of tabs.
export default function CmsShell<Id extends string>({
    workspace,
    workspaceHint,
    sections,
    current,
    onSelect,
    title,
    action,
    footerLink,
    children,
}: CmsShellProps<Id>) {
    return (
        <div className="-mx-4 -my-6 grid min-h-[calc(100dvh-8rem)] grid-rows-[auto_1fr] bg-store-tile lg:grid-rows-none sm:-mx-6 lg:-mx-8 lg:-my-10 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <aside className="border-b border-store-border bg-store-surface lg:border-r lg:border-b-0">
                <div className="lg:sticky lg:top-28">
                    <div className="px-4 pt-4 pb-3 sm:px-6 lg:px-5 lg:pt-6">
                        <p className="truncate font-semibold text-store-ink">
                            {workspace}
                        </p>
                        <p className="text-xs text-store-muted">
                            {workspaceHint}
                        </p>
                    </div>
                    {sections.length > 1 && (
                        <nav aria-label="CMS sections">
                            <ul className="flex gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] sm:px-5 lg:flex-col lg:px-3 lg:pb-6 [&::-webkit-scrollbar]:hidden">
                                {sections.map((section) => {
                                    const active = section.id === current;
                                    return (
                                        <li
                                            className="shrink-0"
                                            key={section.id}
                                        >
                                            <button
                                                type="button"
                                                aria-current={
                                                    active ? "page" : undefined
                                                }
                                                onClick={() =>
                                                    onSelect(section.id)
                                                }
                                                className={`w-full justify-between gap-3 rounded-field px-3 text-sm font-medium ${
                                                    active
                                                        ? "bg-store-primary-soft text-store-primary hover:bg-store-primary-soft"
                                                        : "bg-transparent text-store-ink hover:bg-store-tile"
                                                }`}
                                            >
                                                <span>{section.label}</span>
                                                {section.badge && (
                                                    <span
                                                        className={`text-xs tabular-nums ${active ? "text-store-primary" : "text-store-muted"}`}
                                                    >
                                                        {section.badge}
                                                    </span>
                                                )}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </nav>
                    )}
                    {footerLink && (
                        <p className="hidden border-t border-store-border px-5 py-4 text-sm lg:block">
                            <Link href={footerLink.href}>
                                {footerLink.label}
                            </Link>
                        </p>
                    )}
                </div>
            </aside>
            <div className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
                <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                    <h1 className="text-[clamp(1.75rem,3vw,2.25rem)]">
                        {title}
                    </h1>
                    {action}
                </div>
                {children}
            </div>
        </div>
    );
}
