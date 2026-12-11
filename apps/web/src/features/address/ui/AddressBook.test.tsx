// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { api, renderWithStore, setupApiServer } from "@/test/api-server";
import type { DeliveryAddress } from "@/entities/address/model/address.schema";
import AddressBook from "./AddressBook";

vi.mock("next/dynamic", () => ({ default: () => () => null }));

const server = setupApiServer();
const date = "2026-01-02T03:04:05.000Z";
const home = {
    id: "00000000-0000-4000-8000-000000000001",
    label: "Home",
    address: "221B Baker Street, London",
    lat: "51.523767",
    lng: "-0.158555",
    isDefault: true,
    createdAt: date,
};
const work = {
    ...home,
    id: "00000000-0000-4000-8000-000000000002",
    label: "Work",
    address: "10 Downing Street, London",
    isDefault: false,
};

describe("AddressBook", () => {
    it("selects an address and makes it the default", async () => {
        let patched: unknown;
        server.use(
            http.get(`${api}/addresses`, () => HttpResponse.json([home, work])),
            http.patch(`${api}/addresses/${work.id}`, async ({ request }) => {
                patched = await request.json();
                return HttpResponse.json({ ...work, isDefault: true });
            }),
        );
        const onSelect = vi.fn<(address: DeliveryAddress) => void>();
        renderWithStore(
            <AddressBook selectedId={home.id} onSelect={onSelect} />,
        );
        const events = userEvent.setup();
        await events.click(await screen.findByRole("radio", { name: /Work/ }));
        expect(onSelect).toHaveBeenCalledWith(
            expect.objectContaining({ id: work.id }),
        );
        await events.click(
            screen.getByRole("button", { name: /Make default/ }),
        );
        await vi.waitFor(() => expect(patched).toEqual({ isDefault: true }));
    });

    it("deletes an address", async () => {
        let addresses = [home, work];
        server.use(
            http.get(`${api}/addresses`, () => HttpResponse.json(addresses)),
            http.delete(`${api}/addresses/:id`, ({ params }) => {
                addresses = addresses.filter((item) => item.id !== params.id);
                return new HttpResponse(null, { status: 204 });
            }),
        );
        renderWithStore(<AddressBook />);
        await userEvent
            .setup()
            .click(await screen.findByRole("button", { name: "Delete Work" }));
        await vi.waitFor(() =>
            expect(screen.queryByText("10 Downing Street, London")).toBeNull(),
        );
    });
});
