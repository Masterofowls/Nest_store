// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import RouteError from "./error";

it("explains the failure and retries on request", async () => {
    const reset = vi.fn<() => void>();
    render(<RouteError error={new Error("boom")} reset={reset} />);
    expect(
        screen.getByRole("heading", { name: "This page couldn't load" }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go home" })).toBeTruthy();
    await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
});
