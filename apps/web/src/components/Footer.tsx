import Link from "next/link";

export default function Footer() {
    return (
        <footer className="mt-16 bg-store-tile text-xs text-store-muted">
            <nav
                aria-label="Footer"
                className="mx-auto max-w-[1280px] px-4 pt-6 sm:px-6 lg:px-8"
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
            <p className="mx-auto max-w-[1280px] px-4 py-4 sm:px-6 lg:px-8">
                SelMe
            </p>
        </footer>
    );
}
