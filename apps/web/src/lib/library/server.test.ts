import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiGet } from "./server";

vi.mock("next/headers", () => ({ cookies: async () => ({ toString: () => "session=x" }) }));

const fetchMock = vi.fn<typeof fetch>();
const answer = (status: number, body = "{}") => new Response(body, { status });

describe("apiGet", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv("API_ORIGIN", "http://api.test:5080");
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("waits for an API that is still starting", async () => {
    fetchMock
      .mockResolvedValueOnce(answer(502))
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(answer(200, '{"a":1}'));

    const result = apiGet("/api/x");
    await vi.runAllTimersAsync();

    expect(await result).toEqual({ status: "ok", data: { a: 1 } });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    // Without a signal of its own, React would answer a repeated fetch from memory.
    const signals = fetchMock.mock.calls.map(([, init]) => init?.signal);
    expect(new Set(signals).size).toBe(3);
    expect(signals.every((signal) => signal instanceof AbortSignal)).toBe(true);
  });

  it("gives up after about 30 seconds", async () => {
    fetchMock.mockImplementation(async () => answer(503));
    const started = Date.now();

    const result = apiGet("/api/x");
    await vi.runAllTimersAsync();

    expect(await result).toEqual({ status: "error" });
    expect(Date.now() - started).toBeLessThanOrEqual(30_000);
  });

  it.each([
    [401, "unauthorized"],
    [404, "not-found"],
    [500, "error"],
  ])("does not repeat a %i answer", async (status, expected) => {
    fetchMock.mockResolvedValue(answer(status));

    expect(await apiGet("/api/x")).toEqual({ status: expected });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
