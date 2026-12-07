// @vitest-environment jsdom

import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { makeStore } from "@/app/store";
import { api, setupApiServer } from "@/test/api-server";
import { baseApi } from "./baseApi";

const server = setupApiServer();
const user = {
    id: "user-1",
    name: "Buyer",
    email: "buyer@example.test",
    emailVerified: true,
    image: null,
};

function loadCurrentUser() {
    const store = makeStore();
    return store.dispatch(baseApi.endpoints.getCurrentUser.initiate());
}

describe("getCurrentUser", () => {
    it("skips /users/me when the session check reports no session", async () => {
        const me = vi.fn<() => Response>(() => HttpResponse.json(user));
        server.use(
            http.get(`${api}/api/auth/get-session`, () =>
                HttpResponse.json(null),
            ),
            http.get(`${api}/users/me`, me),
        );
        const result = await loadCurrentUser();
        expect(result.data).toBeNull();
        expect(me).not.toHaveBeenCalled();
    });

    it("loads the user when a session exists", async () => {
        server.use(http.get(`${api}/users/me`, () => HttpResponse.json(user)));
        const result = await loadCurrentUser();
        expect(result.data).toMatchObject({ id: "user-1" });
    });

    it("falls back to /users/me when the session check fails", async () => {
        server.use(
            http.get(
                `${api}/api/auth/get-session`,
                () => new HttpResponse(null, { status: 500 }),
            ),
            http.get(
                `${api}/users/me`,
                () => new HttpResponse(null, { status: 401 }),
            ),
        );
        const result = await loadCurrentUser();
        expect(result.data).toBeNull();
    });
});
