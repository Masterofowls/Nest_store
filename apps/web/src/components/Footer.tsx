import Link from "next/link";
import InstallAppButton from "@/features/pwa/ui/InstallAppButton";
import BrandMark from "./BrandMark";

export default function Footer() {
    return (
        <footer className="mt-16 bg-store-tile text-xs text-store-muted">
            <nav
                aria-label="Footer"
                className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8"
            >
                <ul className="flex flex-wrap gap-x-6 gap-y-2 border-b border-store-border pb-4">
                    <li>
                        <Link
                            className="text-store-ink/80 hover:text-store-ink hover:underline"
                            href="/catalog"
                        >
                            Catalog
                        </Link>
                    </li>
                    <li>
                        <Link
                            className="text-store-ink/80 hover:text-store-ink hover:underline"
                            href="/profile"
                        >
                            Profile
                        </Link>
                    </li>
                </ul>
            </nav>
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
                <p className="m-0 flex items-center gap-2 font-semibold">
                    <BrandMark className="size-6" />
                    SelMe
                </p>
                <InstallAppButton />
            </div>
        </footer>
    );
}
