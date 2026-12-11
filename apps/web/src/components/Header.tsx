"use client";

import Link from "next/link";
import BrandMark from "./BrandMark";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { useAppSelector } from "@/app/hooks";
import { selectComparedIds } from "@/features/compare/model/compareSlice";
import {
    useGetCurrentUserQuery,
    useSignOutMutation,
} from "@/shared/api/baseApi";
import CatalogMenu from "./CatalogMenu";
import CategoryChips from "./CategoryChips";
import HeaderSearch from "./HeaderSearch";
import {
    BoxIcon,
    CartIcon,
    HeartIcon,
    ScaleIcon,
    UserIcon,
} from "./StoreIcons";
import { useShopCounts } from "./useShopCounts";

type ShortcutLinkProps = {
    href: string;
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    count?: number;
    // Singular and plural words read after the count by screen readers.
    countNoun?: [string, string];
    children: ReactNode;
};

// Icon with its label underneath on wide screens, and a red count badge.
function ShortcutLink({
    href,
    icon: Icon,
    count,
    countNoun = ["item", "items"],
    children,
}: ShortcutLinkProps) {
    return (
        <Link
            className="relative flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-control px-1.5 text-store-ink hover:text-store-primary"
            href={href}
        >
            <span className="sr-only">{children}</span>
            <span className="relative">
                <Icon className="size-6" />
                {count !== undefined && count > 0 && (
                    <span className="absolute -top-1.5 left-3.5 min-w-[1.125rem] rounded-full bg-store-sale px-1 text-center text-[0.625rem] leading-[1.125rem] font-bold text-white">
                        {count > 99 ? "99+" : count}
                        <span className="sr-only">
                            {` ${count === 1 ? countNoun[0] : countNoun[1]}`}
                        </span>
                    </span>
                )}
            </span>
            <span
                aria-hidden="true"
                className="hidden max-w-20 truncate text-xs lg:block"
            >
                {children}
            </span>
        </Link>
    );
}

export default function Header() {
    const {
        data: user,
        isLoading,
        isError,
        refetch,
    } = useGetCurrentUserQuery();
    const [signOut, { isLoading: isSigningOut, isError: isSignOutError }] =
        useSignOutMutation();
    const { cartCount, favouriteCount, activeOrderCount } = useShopCounts();
    const comparedCount = useAppSelector(selectComparedIds).length;

    return (
        <header className="relative z-30 border-b border-store-border bg-store-surface sm:sticky sm:top-0">
            <div className="mx-auto grid max-w-[1440px] grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-x-5 lg:px-8">
                <Link
                    className="flex items-center gap-2 font-display text-[1.625rem] leading-none font-black tracking-[-0.04em] text-store-primary hover:text-store-primary-hover"
                    href="/"
                >
                    <BrandMark className="size-8 shrink-0" />
                    SelMe
                </Link>

                <div className="col-span-2 row-start-2 flex items-stretch gap-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
                    <CatalogMenu />
                    <HeaderSearch />
                </div>

                <nav
                    aria-label="Shortcuts"
                    className="col-start-2 row-start-1 hidden justify-self-end sm:block lg:col-start-3"
                >
                    <ul className="flex items-center gap-1">
                        {comparedCount > 0 && (
                            <li>
                                <ShortcutLink
                                    href="/compare"
                                    icon={ScaleIcon}
                                    count={comparedCount}
                                >
                                    Compare
                                </ShortcutLink>
                            </li>
                        )}
                        {user ? (
                            <>
                                <li>
                                    <ShortcutLink
                                        href="/orders"
                                        icon={BoxIcon}
                                        count={activeOrderCount}
                                        countNoun={[
                                            "active order",
                                            "active orders",
                                        ]}
                                    >
                                        Orders
                                    </ShortcutLink>
                                </li>
                                <li>
                                    <ShortcutLink
                                        href="/favourites"
                                        icon={HeartIcon}
                                        count={favouriteCount}
                                    >
                                        Favourites
                                    </ShortcutLink>
                                </li>
                                <li>
                                    <ShortcutLink
                                        href="/cart"
                                        icon={CartIcon}
                                        count={cartCount}
                                    >
                                        Cart
                                    </ShortcutLink>
                                </li>
                                <li>
                                    <ShortcutLink
                                        href="/profile"
                                        icon={UserIcon}
                                    >
                                        {user.name}
                                    </ShortcutLink>
                                </li>
                            </>
                        ) : (
                            !isLoading && (
                                <li>
                                    <ShortcutLink href="/login" icon={UserIcon}>
                                        Sign in
                                    </ShortcutLink>
                                </li>
                            )
                        )}
                    </ul>
                </nav>
            </div>

            {user && (
                <nav
                    aria-label="Main"
                    className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8"
                >
                    <ul className="flex flex-wrap items-center gap-x-5 text-xs text-store-muted">
                        <li>
                            <Link
                                className="inline-flex min-h-9 items-center text-store-muted hover:text-store-ink"
                                href="/seller"
                            >
                                Seller CMS
                            </Link>
                        </li>
                        {user.isAdmin && (
                            <li>
                                <Link
                                    className="inline-flex min-h-9 items-center text-store-muted hover:text-store-ink"
                                    href="/admin"
                                >
                                    Admin
                                </Link>
                            </li>
                        )}
                        <li className="ml-auto">
                            <button
                                className="min-h-9 border-0 bg-transparent px-0 text-xs font-normal text-store-muted hover:bg-transparent hover:text-store-ink"
                                type="button"
                                disabled={isSigningOut}
                                onClick={() => void signOut()}
                            >
                                {isSigningOut ? "Signing out…" : "Sign out"}
                            </button>
                        </li>
                    </ul>
                </nav>
            )}
            <CategoryChips />
            {isError && (
                <p
                    className="mx-auto max-w-[1440px] px-4 pb-3 text-store-danger"
                    role="alert"
                >
                    Couldn't check your session.{" "}
                    <button type="button" onClick={() => void refetch()}>
                        Retry
                    </button>
                </p>
            )}
            {isSignOutError && (
                <p
                    className="mx-auto max-w-[1440px] px-4 pb-3 text-store-danger"
                    role="alert"
                >
                    Couldn't sign out. Try again.
                </p>
            )}
        </header>
    );
}
