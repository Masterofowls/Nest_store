"use client";

import Link from "next/link";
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
    children: ReactNode;
};

function ShortcutLink({
    href,
    icon: Icon,
    count,
    children,
}: ShortcutLinkProps) {
    return (
        <Link
            className="relative flex min-h-11 min-w-11 items-center justify-center rounded-control text-store-ink/80 hover:text-store-ink"
            href={href}
        >
            <Icon className="size-[1.375rem]" />
            <span className="sr-only">{children}</span>
            {count !== undefined && count > 0 && (
                <span className="absolute top-1 left-1/2 ml-1 min-w-[1.125rem] rounded-full bg-store-ink px-1 text-center text-[0.625rem] leading-[1.125rem] font-semibold text-white">
                    {count}
                    <span className="sr-only">
                        {count === 1 ? " item" : " items"}
                    </span>
                </span>
            )}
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
    const { cartCount, favouriteCount } = useShopCounts();
    const comparedCount = useAppSelector(selectComparedIds).length;

    return (
        <header className="relative z-30 border-b border-black/[0.06] bg-store-glass backdrop-blur-xl backdrop-saturate-150 sm:sticky sm:top-0">
            <div className="mx-auto grid max-w-[1280px] grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6 lg:grid-cols-[auto_minmax(0,36rem)_1fr] lg:gap-x-6 lg:px-8">
                <Link
                    className="font-display text-lg font-semibold tracking-display text-store-ink hover:text-store-ink/70"
                    href="/"
                >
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
                                    <ShortcutLink href="/orders" icon={BoxIcon}>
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
                    className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8"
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
                    className="mx-auto max-w-[1280px] px-4 pb-3 text-store-danger"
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
                    className="mx-auto max-w-[1280px] px-4 pb-3 text-store-danger"
                    role="alert"
                >
                    Couldn't sign out. Try again.
                </p>
            )}
        </header>
    );
}
