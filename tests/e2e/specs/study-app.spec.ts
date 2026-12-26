import AxeBuilder from "@axe-core/playwright";

import { expect, menu, newEmail, saved, signIn, test } from "./support/study";

// ADR 0009: the study app keeps everything in the account, not in the browser.
test("a word and its practice are there in another browser, and gone from the first one after signing out", async ({
  page,
  browser,
}) => {
  const email = newEmail();
  await signIn(page, email);
  await expect(
    page.getByRole("heading", { name: "Hôm nay gặp từ nào mới?" }),
  ).toBeVisible();

  await page.goto("/#/them");
  await page.getByLabel("Từ hoặc cụm từ tiếng Anh").fill("borrow");
  const meaning = page.getByLabel(/^Nghĩa tiếng Việt/u);
  await expect(meaning).toHaveValue("mượn"); // filled in from the word list
  await meaning.fill("mượn <b>tạm</b>");
  await saved(page, () =>
    page.getByRole("button", { name: "Lưu, nhập từ tiếp" }).click(),
  );
  await page.goto("/#/bo");
  await page.getByRole("link", { name: /Từ của tôi/u }).click();
  await page.getByRole("button", { name: /^borrow/u }).click();
  // What people type is text, never markup.
  await expect(page.locator(".mean")).toHaveText("mượn <b>tạm</b>");
  await saved(page, () =>
    page.getByRole("button", { name: "Đánh dấu đã thuộc" }).click(),
  );

  // A browser that has only the session: a second code for one email has to wait a minute.
  const { cookies } = await page.context().storageState();
  const other = await browser.newContext({
    storageState: { cookies, origins: [] },
  });
  await other.route(/^https:\/\//u, (route) => route.abort());
  const phone = await other.newPage();
  await phone.goto("/#/bo");
  await expect(phone.getByRole("link", { name: /Từ của tôi/u })).toContainText(
    "100% đã thuộc",
  );
  await other.close();

  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await page.goto("/#/toi");
  await expect(page.getByText(`Đang đăng nhập bằng ${email}`)).toBeVisible();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/auth\/login$/u);
  await page.goBack();
  await expect(page).toHaveURL(/\/auth\/login$/u);
  expect((await page.request.get("/api/study")).status()).toBe(401);
});

test("changes made in two open tabs are both kept", async ({
  page,
  context,
}) => {
  await signIn(page, newEmail());
  const second = await context.newPage();
  await second.goto("/#/bo");
  await expect(
    second.getByRole("heading", { name: "Bộ từ của bạn" }),
  ).toBeVisible();

  const create = async (tab: typeof page, name: string) => {
    await tab.goto("/#/bo");
    await tab.getByRole("button", { name: "Tạo bộ mới" }).click();
    await tab.getByLabel("Tên bộ từ").fill(name);
    await saved(tab, () =>
      tab.getByRole("button", { name: "Tạo bộ từ", exact: true }).click(),
    );
  };
  await create(page, "Du lịch");
  await create(second, "Công việc");

  await page.goto("/#/bo");
  await page.reload();
  await expect(page.getByRole("link", { name: /Du lịch/u })).toBeVisible();
  await expect(page.getByRole("link", { name: /Công việc/u })).toBeVisible();
});

test("a change made while the server is unreachable is announced and saved later", async ({
  page,
}) => {
  await signIn(page, newEmail());
  await page.route("**/api/study/changes", (route) =>
    route.fulfill({ status: 502, body: "" }),
  );
  await page.goto("/#/bo");
  await page.getByRole("button", { name: "Tạo bộ mới" }).click();
  await page.getByLabel("Tên bộ từ").fill("Khi mất mạng");
  await page.getByRole("button", { name: "Tạo bộ từ", exact: true }).click();
  const warning = page.getByText("Chưa lưu được lên máy chủ");
  await expect(warning).toBeVisible({ timeout: 15_000 });

  await page.unroute("**/api/study/changes");
  await saved(page, () =>
    page.getByRole("button", { name: "Thử ngay" }).click(),
  );
  await expect(warning).toBeHidden();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Khi mất mạng" }),
  ).toBeVisible();
});

test("opening the app waits for a server that is starting", async ({
  page,
}) => {
  await signIn(page, newEmail());
  let refusals = 2;
  await page.route("**/api/study", (route) =>
    refusals-- > 0
      ? route.fulfill({ status: 502, body: "" })
      : route.fallback(),
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Máy chủ đang khởi động…" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Hôm nay gặp từ nào mới?" }),
  ).toBeVisible({ timeout: 15_000 });
});

test("a backup of the earlier browser-only app can be restored into the account", async ({
  page,
}) => {
  await signIn(page, newEmail(), "/#/toi");
  // Signing in returns to the page that was asked for.
  await expect(page.getByRole("heading", { name: "Lịch học" })).toBeVisible();
  const word = {
    id: "w1",
    set: "s1",
    en: "island",
    vi: "hòn đảo",
    lv: 3,
    due: 9e15,
    ok: 4,
    bad: 0,
    created: 1,
    last: 1,
  };
  const backup = {
    v: 1,
    coins: 120,
    sets: [{ id: "s1", name: "Bộ cũ", color: "#e8385a", created: 1 }],
    words: [word, { ...word, id: "lost", set: "no-such-set" }],
    cfg: { goal: 50 },
  };
  await page.getByLabel("Khôi phục từ file").setInputFiles({
    name: "sao-luu.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await saved(page, () =>
    page.getByRole("button", { name: "Khôi phục", exact: true }).click(),
  );
  await page.goto("/#/bo");
  await page.reload();
  await expect(page.getByRole("link", { name: /Bộ cũ/u })).toContainText(
    "1 từ",
  );
  await expect(page.getByRole("link", { name: "Xu" })).toContainText("120");
});

test("a round of practice is played to the end and its coins are kept", async ({
  page,
}) => {
  await signIn(page, newEmail());
  await page.goto("/#/lotrinh");
  await page.locator(".path button").first().click();
  await saved(page, () =>
    page.getByRole("button", { name: "Bắt đầu học" }).click(),
  );
  await page.goto("/#/luyen");
  await expect(menu(page, "Luyện tập")).toHaveAttribute("aria-current", "page");
  await page
    .getByRole("button", { name: /Trắc nghiệm/u })
    .first()
    .click();
  await page.getByRole("button", { name: /^Từ sang nghĩa/u }).click();
  for (let turn = 0; turn < 40; turn++) {
    const done = page.locator(".result");
    const option = page.locator(".op:not(:disabled)").first();
    await expect(done.or(option).first()).toBeVisible();
    if (await done.isVisible()) break;
    await option.click();
    const next = page.getByRole("button", { name: /Tiếp|Câu sau|Xem kết quả/u });
    if (await next.first().isVisible()) await next.first().click();
  }
  await expect(page.locator(".result")).toBeVisible();
  await page.goto("/#/toi");
  await expect(async () => {
    const study = await (await page.request.get("/api/study")).json();
    expect(study.profile.history).toHaveLength(1);
  }).toPass();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Lượt gần đây" }),
  ).toBeVisible();
});

for (const path of ["/#/", "/#/them", "/#/nguphap", "/#/nguphap/them", "/#/toi"])
  test(`${path} fits the screen and has no serious accessibility problem`, async ({
    page,
  }) => {
    await signIn(page, newEmail(), path);
    await expect(page.locator("h1").first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id}: ${v.nodes[0]?.html}`),
    ).toEqual([]);
  });
