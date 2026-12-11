"use client";

import { useEffect, useState } from "react";

// Chrome and Edge fire this event; other browsers install from their menus.
type InstallPromptEvent = Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallAppButton() {
    const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);

    useEffect(() => {
        const onPrompt = (event: Event) => {
            event.preventDefault();
            setPrompt(event as InstallPromptEvent);
        };
        const onInstalled = () => setPrompt(null);
        window.addEventListener("beforeinstallprompt", onPrompt);
        window.addEventListener("appinstalled", onInstalled);
        return () => {
            window.removeEventListener("beforeinstallprompt", onPrompt);
            window.removeEventListener("appinstalled", onInstalled);
        };
    }, []);

    if (!prompt) return null;

    async function install() {
        if (!prompt) return;
        await prompt.prompt();
        await prompt.userChoice;
        setPrompt(null);
    }

    return (
        <button
            type="button"
            className="min-h-11 border border-store-border bg-store-surface text-sm text-store-ink"
            onClick={() => void install()}
        >
            Install the SelMe app
        </button>
    );
}
