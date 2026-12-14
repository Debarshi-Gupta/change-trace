// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "./App";

beforeEach(() => { window.history.replaceState({}, "", "/"); });
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });
describe("ChangeTrace sample experience", () => {
  it("renders the public PR form and offline sample choice", () => {
    render(<App />);
    expect(screen.getByLabelText("Repository or pull request URL").getAttribute("autocomplete")).toBe("off");
    expect(screen.getByLabelText("Pull request number").getAttribute("autocomplete")).toBe("off");
    expect(screen.getByRole("button", { name: /explore sample/i })).toBeTruthy();
    expect(screen.getByText(/Source is inspected locally/i)).toBeTruthy();
  });
  it("opens a prominently labelled precomputed sample report", () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: /explore sample/i }).at(-1)!);
    expect(screen.getAllByText(/PRECOMPUTED SAMPLE/i).length).toBeGreaterThan(0);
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
  it("maps an unconfigured archive proxy to actionable copy without substituting the sample", async () => {
    vi.stubEnv("VITE_ARCHIVE_PROXY_URL", "");
    render(<App />);
    fireEvent.change(screen.getByLabelText("Repository or pull request URL"), { target: { value: "https://github.com/acme/app" } });
    fireEvent.change(screen.getByLabelText("Pull request number"), { target: { value: "7" } });
    fireEvent.click(screen.getAllByRole("button", { name: /analyze public pr/i })[0]!);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("no archive Worker configured");
    expect(alert.textContent).toContain("will not be used as a substitute");
    expect(screen.getByRole("link", { name: "View capabilities" }).getAttribute("href")).toBe("/capabilities");
    expect(screen.queryByText("LIVE ANALYSIS")).toBeNull();
  });
});
