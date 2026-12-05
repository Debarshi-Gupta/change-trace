// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "./App";

afterEach(cleanup);
describe("ChangeTrace sample experience", () => {
  it("renders the public PR form and offline sample choice", () => {
    render(<App />);
    expect(screen.getByLabelText("Repository or pull request URL")).toBeTruthy();
    expect(screen.getByRole("button", { name: /explore sample/i })).toBeTruthy();
    expect(screen.getByText(/Source is inspected locally/i)).toBeTruthy();
  });
  it("opens a prominently labelled precomputed sample report", () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: /explore sample/i }).at(-1)!);
    expect(screen.getByText(/PRECOMPUTED SAMPLE/i)).toBeTruthy();
    expect(screen.getByText(/does not represent a live repository scan/i)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Remove deprecated customer identifier" })).toBeTruthy();
  });
  it("rejects invalid live input without starting a network request", () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Repository or pull request URL"), { target: { value: "https://gitlab.com/acme/repo" } });
    fireEvent.change(screen.getByLabelText("Pull request number"), { target: { value: "3" } });
    fireEvent.click(screen.getAllByRole("button", { name: /analyze public pr/i })[0]!);
    expect(screen.getByRole("alert").textContent).toContain("Only clean HTTPS github.com");
  });
});
