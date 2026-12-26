import { fireEvent, screen, waitFor, within } from "@testing-library/react";

import { renderWithIntl } from "@/test/intl";

import { AdminDashboard } from "./dashboard";

const router = { replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const days = Array.from({ length: 30 }, (_, i) => ({
  date: `2026-12-${String(i + 1).padStart(2, "0")}`,
  newAccounts: 0,
  active: i === 29 ? 3 : 0,
}));
const overview = { total: 1234, new7: 5, new30: 9, activeToday: 3, active7: 4, active30: 6, neverStudied: 2, days };
const row = {
  email: "an@example.com",
  name: "An",
  isAdmin: false,
  createdAt: "2026-12-01T20:00:00Z",
  lastStudied: null,
  studyDays: 0,
  answers: 0,
  correct: 0,
  sets: 1,
  words: 48,
  learned: 7,
};

function mockApi(answer: (url: string) => [number, unknown]) {
  const urls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      urls.push(url);
      const [status, body] = answer(url);
      return new Response(JSON.stringify(body), { status });
    }),
  );
  return urls;
}

beforeEach(() => router.replace.mockReset());
afterEach(() => vi.unstubAllGlobals());

describe("AdminDashboard", () => {
  it("shows the numbers and the accounts, and searches from the first page", async () => {
    const urls = mockApi((url) =>
      url.includes("overview")
        ? [200, overview]
        : [
            200,
            {
              items: [row, { ...row, email: "b@example.com", answers: 8, correct: 6 }],
              page: 1,
              pageSize: 20,
              total: 45,
            },
          ],
    );
    renderWithIntl(<AdminDashboard />);

    expect(await screen.findByText("1.234")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /^Người học mỗi ngày: cao nhất 3 trong một ngày, hôm nay 3/u }),
    ).toBeVisible();
    const line = within((await screen.findByText("an@example.com")).closest("tr")!);
    expect(line.getByText("Chưa học")).toBeInTheDocument();
    expect(line.getByText("–")).toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Trang sau" }));
    await waitFor(() => expect(urls.at(-1)).toContain("page=2"));
    fireEvent.change(screen.getByLabelText("Tìm theo email hoặc tên"), { target: { value: " a&b " } });
    await waitFor(() => expect(urls.at(-1)).toBe("/api/admin/learners?search=a%26b&sort=last&page=1"));
  });

  it("sends visitors to sign in and back", async () => {
    mockApi(() => [401, {}]);
    renderWithIntl(<AdminDashboard />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/auth/login?next=/admin"));
  });

  it("shows no numbers without the permission", async () => {
    const urls = mockApi(() => [403, {}]);
    renderWithIntl(<AdminDashboard />);
    expect(await screen.findByRole("heading", { name: "Bạn không có quyền xem trang này" })).toBeVisible();
    expect(urls).toEqual(["/api/admin/overview"]);
  });

  it("offers another try after a failure", async () => {
    let broken = true;
    mockApi((url) =>
      broken
        ? [500, {}]
        : url.includes("overview")
          ? [200, overview]
          : [200, { items: [], page: 1, pageSize: 20, total: 0 }],
    );
    renderWithIntl(<AdminDashboard />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Chưa tải được số liệu.");
    broken = false;
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Không có tài khoản nào khớp.")).toBeInTheDocument();
  });
});
