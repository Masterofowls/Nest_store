import { describe, expect, it } from "vitest";
import { orderCode } from "./OrderPass";

describe("orderCode", () => {
    it("formats the first eight hex digits as a readable code", () => {
        expect(orderCode("0a1b2c3d-4e5f-4000-8000-000000000006")).toBe(
            "0A1B-2C3D",
        );
    });
});
