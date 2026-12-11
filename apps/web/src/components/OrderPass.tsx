"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import QRCode from "qrcode";

type OrderPassProps = {
    orderId: string;
    cancelled: boolean;
    pickup: boolean;
};

// Short code a buyer can read aloud when the QR code can't be scanned.
export function orderCode(orderId: string) {
    const hex = orderId.replaceAll("-", "").slice(0, 8).toUpperCase();
    return `${hex.slice(0, 4)}-${hex.slice(4)}`;
}

export default function OrderPass({
    orderId,
    cancelled,
    pickup,
}: OrderPassProps) {
    const [qrCode, setQrCode] = useState("");
    const [failed, setFailed] = useState(false);
    const code = orderCode(orderId);

    useEffect(() => {
        if (cancelled) return;
        let active = true;
        const payload = `${window.location.origin}/orders/${orderId}`;
        void QRCode.toDataURL(payload, {
            margin: 1,
            width: 320,
            color: { dark: "#001a34", light: "#ffffff" },
        })
            .then((dataUrl) => {
                if (active) setQrCode(dataUrl);
            })
            .catch(() => {
                if (active) setFailed(true);
            });
        return () => {
            active = false;
        };
    }, [orderId, cancelled]);

    return (
        <section
            aria-labelledby="order-pass-heading"
            className="grid justify-items-center gap-3 rounded-panel bg-store-primary p-6 text-center text-white"
        >
            <h2 id="order-pass-heading" className="m-0 text-xl text-white">
                {pickup ? "Pickup pass" : "Delivery pass"}
            </h2>
            {cancelled ? (
                <p className="m-0">
                    This order was cancelled; the pass is void.
                </p>
            ) : (
                <>
                    <div className="grid size-48 place-items-center rounded-tile bg-white p-3">
                        {qrCode ? (
                            <Image
                                src={qrCode}
                                alt={`QR code for order ${code}`}
                                width={168}
                                height={168}
                                unoptimized
                            />
                        ) : (
                            <span className="text-sm text-store-muted">
                                {failed
                                    ? "QR code unavailable"
                                    : "Creating QR code…"}
                            </span>
                        )}
                    </div>
                    <p className="m-0 text-3xl font-bold tracking-wider tabular-nums">
                        {code}
                    </p>
                    <p className="m-0 max-w-64 text-sm text-white/85">
                        {pickup
                            ? "Show this code at the pickup point to collect the order."
                            : "Show this code to the courier when the order arrives."}
                    </p>
                </>
            )}
        </section>
    );
}
