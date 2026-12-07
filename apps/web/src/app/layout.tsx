import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import MobileTabBar from "@/components/MobileTabBar";
import StoreProvider from "./StoreProvider";

export const metadata: Metadata = {
    title: { default: "SelMe", template: "%s | SelMe" },
    description: "Browse products from independent sellers.",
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
                            className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-10"
                            tabIndex={-1}
                        >
                            {children}
                        </div>
                        <Footer />
                        <MobileTabBar />
                    </StoreProvider>
                </Suspense>
            </body>
        </html>
    );
}
