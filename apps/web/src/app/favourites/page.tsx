import type { Metadata } from "next";
import Favourites from "@/components/Favourites";

export const metadata: Metadata = {
    title: "Favourites",
    robots: { index: false, follow: false },
};

export default function FavouritesPage() {
    return (
        <main>
            <Favourites />
        </main>
    );
}
