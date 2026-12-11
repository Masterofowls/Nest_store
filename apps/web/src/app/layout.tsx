import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import MobileTabBar from "@/components/MobileTabBar";
import PwaStatus from "@/features/pwa/ui/PwaStatus";
import { siteUrl } from "@/shared/config/site-url";
import StoreProvider from "./StoreProvider";

const SITE_NAME = "SelMe";
const SITE_DESCRIPTION =
    "Electronics, home goods and clothing from independent sellers, with courier delivery and pickup points.";

export const metadata: Metadata = {
    metadataBase: siteUrl(),
    title: {
        default: `${SITE_NAME}: marketplace of independent sellers`,
        template: `%s | ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    alternates: { canonical: "/" },
    openGraph: {
        type: "website",
        siteName: SITE_NAME,
        locale: "en_US",
        url: "/",
        title: SITE_NAME,
        description: SITE_DESCRIPTION,
    },
    twitter: {
        card: "summary",
        title: SITE_NAME,
        description: SITE_DESCRIPTION,
    },
    robots: { index: true, follow: true },
    formatDetection: { telephone: false },
    appleWebApp: {
        capable: true,
        title: SITE_NAME,
        statusBarStyle: "default",
    },
};

export const viewport: Viewport = {
    themeColor: "#1250f0",
    width: "device-width",
    initialScale: 1,
};

const geist = Geist({
    subsets: ["latin", "cyrillic"],
    display: "swap",
    variable: "--font-geist",
});

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" className={geist.variable}>
            <body className="pb-[calc(3.5rem+env(safe-area-inset-bottom))] sm:pb-0">
                <a
                    className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded-tile focus:bg-store-surface focus:p-4"
                    href="#main-content"
                >
                    Skip to content
                </a>
                <Suspense fallback={null}>
                    <StoreProvider>
                        <Header />
                        <div
                            id="main-content"
                            className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-10"
                            tabIndex={-1}
                        >
                            {children}
                        </div>
                        <Footer />
                        <MobileTabBar />
                        <PwaStatus />
                    </StoreProvider>
                </Suspense>
            </body>
        </html>
    );
}
