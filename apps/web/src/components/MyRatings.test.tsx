// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { api, renderWithStore, setupApiServer } from "@/test/api-server";
import MyRatings from "./MyRatings";

const server = setupApiServer();
const date = "2026-01-02T03:04:05.000Z";
const rating = (id: string, productName: string, score: number) => ({
    id,
    productId: "00000000-0000-4000-8000-000000000009",
    productName,
    score,
    comment: null,
    createdAt: date,
    updatedAt: date,
});

describe("MyRatings", () => {
    it("summarises, filters and deletes the buyer's reviews", async () => {
        let ratings = [
            rating("00000000-0000-4000-8000-000000000001", "Keyboard", 5),
            rating("00000000-0000-4000-8000-000000000002", "Mouse", 2),
        ];
        server.use(
            http.get(`${api}/ratings`, () => HttpResponse.json(ratings)),
            http.delete(`${api}/ratings/:id`, ({ params }) => {
                ratings = ratings.filter((item) => item.id !== params.id);
                return new HttpResponse(null, { status: 204 });
            }),
        );
        renderWithStore(<MyRatings />);
        const events = userEvent.setup();
        expect(
            await screen.findByText("2 reviews, average 3.5 of 5"),
        ).not.toBeNull();
        await events.selectOptions(screen.getByLabelText("Show"), "5 stars");
        expect(screen.queryByText("Mouse")).toBeNull();
        expect(screen.getByText("Keyboard")).not.toBeNull();
        await events.click(
            screen.getByRole("button", { name: "Delete review of Keyboard" }),
        );
        expect(
            await screen.findByText("1 review, average 2.0 of 5"),
        ).not.toBeNull();
    });

    it("points buyers without reviews to their orders", async () => {
        server.use(http.get(`${api}/ratings`, () => HttpResponse.json([])));
        renderWithStore(<MyRatings />);
        expect(
            await screen.findByRole("link", { name: "Go to my orders" }),
        ).not.toBeNull();
    });
});
