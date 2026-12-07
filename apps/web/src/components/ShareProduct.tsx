"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import QRCode from "qrcode";
import { QrCodeIcon, ShareIcon } from "./StoreIcons";

type ShareProductProps = { productId: string; slug?: string; name: string };
type Panel = "link" | "qr" | null;

// Share and QR code controls. The link and the QR code stay hidden until the
// buyer asks for them; the QR code is generated only when first opened.
export default function ShareProduct({
    productId,
    slug,
    name,
}: ShareProductProps) {
    const path = `/products/${slug ?? productId}`;
    const panelId = useId();
    const [url, setUrl] = useState(path);
    const [panel, setPanel] = useState<Panel>(null);
    const [qrCode, setQrCode] = useState("");
    const [status, setStatus] = useState("");

    useEffect(() => {
        const absoluteUrl = `${window.location.origin}${path}`;
        let active = true;
        void Promise.resolve().then(() => {
            if (active) setUrl(absoluteUrl);
        });
        return () => {
            active = false;
        };
    }, [path]);

    useEffect(() => {
        if (panel !== "qr" || qrCode || !url.startsWith("http")) return;
        let active = true;
        void QRCode.toDataURL(url)
            .then((dataUrl) => {
                if (active) setQrCode(dataUrl);
            })
            .catch(() => {
                if (active) setStatus("Couldn't create the QR code.");
            });
        return () => {
            active = false;
        };
    }, [panel, qrCode, url]);

    async function share() {
        setStatus("");
        if (typeof navigator.share === "function") {
            try {
                await navigator.share({
                    title: name,
                    url: `${window.location.origin}${path}`,
                });
                return;
            } catch (error) {
                if (
                    error instanceof DOMException &&
                    error.name === "AbortError"
                ) {
                    return;
                }
            }
        }
        setPanel(panel === "link" ? null : "link");
    }

    function toggleQrCode() {
        setStatus("");
        setPanel(panel === "qr" ? null : "qr");
    }

    async function copyLink() {
        try {
            await navigator.clipboard.writeText(url);
            setStatus("Link copied");
        } catch {
            setStatus("Couldn't copy the link. Select and copy the URL above.");
        }
    }

    return (
        <section aria-label="Share this product">
            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    className="gap-2"
                    aria-expanded={panel === "link"}
                    aria-controls={panelId}
                    onClick={() => void share()}
                >
                    <ShareIcon className="size-4" />
                    Share
                </button>
                <button
                    type="button"
                    className="gap-2"
                    aria-expanded={panel === "qr"}
                    aria-controls={panelId}
                    onClick={toggleQrCode}
                >
                    <QrCodeIcon className="size-4" />
                    QR code
                </button>
            </div>
            <div id={panelId} className="mt-3 empty:hidden">
                {panel === "link" && (
                    <div className="flex flex-col items-start gap-2">
                        <p className="break-all text-sm">
                            <a href={url}>{url}</a>
                        </p>
                        <button type="button" onClick={() => void copyLink()}>
                            Copy link
                        </button>
                    </div>
                )}
                {panel === "qr" && qrCode && (
                    <Image
                        className="rounded-tile bg-store-surface"
                        src={qrCode}
                        alt={`QR code for ${name}`}
                        width={180}
                        height={180}
                        unoptimized
                    />
                )}
            </div>
            {status && (
                <output className="mt-2 block text-sm" aria-live="polite">
                    {status}
                </output>
            )}
        </section>
    );
}
