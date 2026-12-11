import { describe, expect, it } from "vitest";
import { serviceWorkerEnabled } from "./service-worker";

describe("serviceWorkerEnabled", () => {
    it("runs in production builds", () => {
        expect(serviceWorkerEnabled({ NODE_ENV: "production" })).toBe(true);
    });

    it("stays off in development unless opted in", () => {
        expect(serviceWorkerEnabled({ NODE_ENV: "development" })).toBe(false);
        expect(
            serviceWorkerEnabled({
                NODE_ENV: "development",
                NEXT_PUBLIC_ENABLE_SW: "true",
            }),
        ).toBe(true);
    });
});
