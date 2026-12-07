// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ShareProduct from "./ShareProduct";

afterEach(() => {
    cleanup();
});

describe("ShareProduct", () => {
    it("shows and copies the link only after Share is clicked", async () => {
        const writeText = vi
            .fn<(text: string) => Promise<void>>()
            .mockResolvedValue();
        const originalClipboard = Object.getOwnPropertyDescriptor(
            navigator,
            "clipboard",
        );
        Object.defineProperty(navigator, "clipboard", {
            value: { writeText },
            configurable: true,
        });
        render(
            <ShareProduct
                productId="00000000-0000-4000-8000-000000000001"
                name="Keyboard"
            />,
        );
        expect(screen.queryByRole("link")).toBeNull();
        expect(screen.queryByRole("img")).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Share" }));
        const link = await screen.findByRole("link");
        expect(link.getAttribute("href")).toBe(
            `${window.location.origin}/products/00000000-0000-4000-8000-000000000001`,
        );
        fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
        expect((await screen.findByRole("status")).textContent).toBe(
            "Link copied",
        );
        expect(writeText).toHaveBeenCalledWith(link.getAttribute("href"));
        if (originalClipboard) {
            Object.defineProperty(navigator, "clipboard", originalClipboard);
        } else {
            Reflect.deleteProperty(navigator, "clipboard");
        }
    });

    it("shows the QR code only after QR code is clicked", async () => {
        render(
            <ShareProduct
                productId="00000000-0000-4000-8000-000000000001"
                name="Keyboard"
            />,
        );
        const toggle = screen.getByRole("button", { name: "QR code" });
        expect(toggle.getAttribute("aria-expanded")).toBe("false");
        expect(screen.queryByRole("img")).toBeNull();

        fireEvent.click(toggle);
        expect(
            await screen.findByRole("img", { name: "QR code for Keyboard" }),
        ).not.toBeNull();
        expect(toggle.getAttribute("aria-expanded")).toBe("true");

        fireEvent.click(toggle);
        expect(screen.queryByRole("img")).toBeNull();
    });

    it("uses the system share sheet when the browser has one", async () => {
        const shareSheet = vi
            .fn<(data: ShareData) => Promise<void>>()
            .mockResolvedValue();
        Object.defineProperty(navigator, "share", {
            value: shareSheet,
            configurable: true,
        });
        render(
            <ShareProduct
                productId="00000000-0000-4000-8000-000000000001"
                slug="keyboard"
                name="Keyboard"
            />,
        );
        fireEvent.click(screen.getByRole("button", { name: "Share" }));
        await vi.waitFor(() =>
            expect(shareSheet).toHaveBeenCalledWith({
                title: "Keyboard",
                url: `${window.location.origin}/products/keyboard`,
            }),
        );
        expect(screen.queryByRole("link")).toBeNull();
        Reflect.deleteProperty(navigator, "share");
    });
});
