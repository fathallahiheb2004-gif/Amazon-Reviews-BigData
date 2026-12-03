import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";
afterEach(() => vi.unstubAllGlobals());
describe("FastAPI adapter", () => {
  it("passes date filters to the prepared monthly endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    vi.stubGlobal("fetch", fetchMock);
    await api.monthly({ from: "2024-03-01", to: "2024-04-30" });
    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/api/monthly-trends");
    expect(url.searchParams.get("from")).toBe("2024-03-01");
    expect(url.searchParams.get("to")).toBe("2024-04-30");
  });
  it("passes product pagination and sorting to the word frequency endpoint", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({
        ok: true,
        json: async () => ({ items: [], total: 0, page: 2, pageSize: 10 }),
      });
    vi.stubGlobal("fetch", fetchMock);
    await api.words({ product: "B00A8O0N9U", page: 2, sort: "asc" }, "frequency");
    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/api/products/B00A8O0N9U/word-frequency");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("pageSize")).toBe("10");
    expect(url.searchParams.get("sort")).toBe("asc");
  });
  it("propagates API errors instead of returning demo totals", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await expect(api.overview()).rejects.toThrow("503");
  });
  it("propagates network errors instead of returning demo totals", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network unavailable")));
    await expect(api.overview()).rejects.toThrow("Unable to reach the FastAPI service");
  });
});
