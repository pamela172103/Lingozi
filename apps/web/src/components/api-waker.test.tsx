import { fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { wakeUrl } from "@/lib/wake-api";
import { ApiWaker } from "./api-waker";

const refresh = vi.fn();
const router = { refresh };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const fetchMock = vi.fn<typeof fetch>();
const url = "https://api.test/health/live";
const healthy = async () => new Response("Healthy");

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  refresh.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("asks once without cookies and leaves the page alone when the API is awake", async () => {
  fetchMock.mockImplementation(healthy);
  render(<ApiWaker url={url} />);
  await vi.advanceTimersByTimeAsync(10_000);
  fireEvent.keyDown(window, { key: "a" });
  await vi.advanceTimersByTimeAsync(10_000);

  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith(url, expect.objectContaining({ credentials: "omit" }));
  expect(refresh).not.toHaveBeenCalled();
});

it("keeps asking a sleeping API and refreshes the page once it answers", async () => {
  fetchMock
    .mockRejectedValueOnce(new TypeError("Failed to fetch"))
    .mockResolvedValueOnce(new Response("", { status: 502 }))
    .mockImplementation(healthy);
  render(<ApiWaker url={url} />);
  await vi.advanceTimersByTimeAsync(10_000);

  expect(fetchMock).toHaveBeenCalledTimes(3);
  expect(refresh).toHaveBeenCalledTimes(1);
});

it("checks again on the first action after a long pause", async () => {
  fetchMock.mockImplementation(healthy);
  render(<ApiWaker url={url} />);
  await vi.advanceTimersByTimeAsync(11 * 60_000);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  fireEvent.pointerDown(window);
  await vi.advanceTimersByTimeAsync(100);

  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("stops when the page is left, and is off on a developer's machine", async () => {
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  render(<ApiWaker url={url} />).unmount();
  await vi.advanceTimersByTimeAsync(30_000);

  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(wakeUrl("http://localhost:5080")).toBeNull();
  expect(wakeUrl("https://api.test")).toBe(url);
});
