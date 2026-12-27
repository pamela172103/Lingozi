import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, menu, newEmail, saved, signIn, test } from "./support/study";

const TERM = "Present perfect";
const SENTENCE = "I have borrowed his umbrella.";

async function prepare(page: Page, wordExample = true) {
  await signIn(page, newEmail(), "/#/toi");
  await expect(page.getByRole("heading", { name: "Lịch học" })).toBeVisible();
  await page.getByRole("radio", { name: "Không giới hạn" }).click();
  await saved(page, () =>
    page.locator('[data-name=next] [data-v="0"]').click(),
  );

  await page.goto("/#/them");
  await page.getByLabel("Từ hoặc cụm từ tiếng Anh").fill("borrow");
  await expect(page.locator("#in-vi")).toHaveValue("mượn");
  if (!wordExample) await page.locator("#in-ex").fill("");
  await saved(page, () =>
    page.getByRole("button", { name: "Lưu, nhập từ tiếp" }).click(),
  );

  await page.goto("/#/nguphap/them");
  await page.getByLabel(/^Tên cấu trúc/u).fill(TERM);
  await page.getByLabel(/^Công thức/u).fill("S + have/has + V3");
  await page.getByRole("button", { name: "Thêm ví dụ" }).click();
  await page.getByLabel("Câu ví dụ 1").fill(SENTENCE);
  await page.getByLabel("Nghĩa tiếng Việt").fill("Tôi đã mượn ô của anh ấy.");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByRole("heading", { name: TERM })).toBeVisible();
}

const study = async (page: Page) =>
  (await (await page.request.get("/api/study")).json()) as {
    words: { en: string; lv: number }[];
    grammar: { lv: number; words: string[]; due: number }[];
    mistakes: { said: string; ans: string; done: number; n: number }[];
  };

test("a sentence practises the structure and its linked word, and a wrong answer goes to the mistake book", async ({
  page,
}) => {
  await prepare(page, false);

  // The saved word inside the example is offered first.
  await page.getByText("Liên kết từ", { exact: true }).click();
  await saved(page, () =>
    page.getByRole("checkbox", { name: /borrow/u }).check(),
  );
  await expect(page.locator("#gl")).toContainText("borrow");

  // Fill in the blank: wrong, asked again, then right.
  await page.getByRole("button", { name: "Luyện cấu trúc này" }).click();
  await page.getByRole("button", { name: /^Điền chỗ trống/u }).click();
  await expect(page.locator(".sent")).toHaveText(
    "I _____ borrowed his umbrella.",
  );
  const answer = page.getByLabel("Câu trả lời");
  await answer.fill("has");
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(page.getByText("Bạn trả lời: has")).toBeVisible();
  await page.getByRole("button", { name: "Tiếp", exact: true }).click();
  await answer.fill("have");
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await saved(page, () =>
    page.getByRole("button", { name: "Tiếp", exact: true }).click(),
  );

  await page.getByRole("button", { name: "Tiếp tục" }).click(); // first round of the day
  await page.getByRole("link", { name: "Xem câu sai trong sổ lỗi" }).click();
  const line = page.locator(".mlist li");
  await expect(line).toHaveCount(1);
  await expect(line.locator(".mbad")).toContainText("has");
  await expect(line.locator(".mok")).toContainText("have");
  const audit = await new AxeBuilder({ page }).include("#w-main").analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);

  // It is in the account, not in the page.
  await page.reload();
  await expect(line).toHaveCount(1);
  await page.getByRole("button", { name: "Luyện lại", exact: true }).click();
  await answer.fill("have");
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(page.getByText("Đúng rồi")).toBeVisible();
  await saved(page, () =>
    page.getByRole("button", { name: "Tiếp", exact: true }).click(),
  );
  await page.getByRole("link", { name: "Xong" }).click();
  await expect(line).toHaveCount(0);
  await page.getByRole("radio", { name: "Đã sửa được" }).click();
  await expect(line).toHaveCount(1);

  // Translating the sentence counts for both.
  await menu(page, "Ngữ pháp").click();
  await page.getByRole("button", { name: "Luyện tập" }).click();
  await page.getByRole("button", { name: /^Dịch Việt sang Anh/u }).click();
  await page.getByLabel("Câu tiếng Anh").fill("i have borrowed his umbrella");
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(page.getByText("Tính luôn cho: borrow")).toBeVisible();
  await saved(page, () =>
    page.getByRole("button", { name: "Tiếp", exact: true }).click(),
  );
  const data = await study(page);
  expect(data.words[0]?.lv).toBe(1);
  expect(data.mistakes[0]?.done).toBeGreaterThan(0);
});

test("a structure is learned, comes back when due and moves up a level", async ({
  page,
}) => {
  await prepare(page);
  await menu(page, "Ngữ pháp").click();
  await page.getByRole("button", { name: "Học 1 cấu trúc mới" }).click();

  // A new structure starts with putting the sentence in order.
  for (const word of ["I", "have", "borrowed", "his", "umbrella"])
    await page
      .locator("#bk")
      .getByRole("button", { name: word, exact: true })
      .click();
  await expect(page.getByText("Đúng rồi")).toBeVisible();
  await saved(page, () =>
    page.getByRole("button", { name: "Tiếp", exact: true }).click(),
  );
  await page.getByRole("button", { name: "Tiếp tục" }).click(); // first round of the day
  await page.getByRole("link", { name: "Xong" }).click();
  await expect(page.getByText(/Lượt ôn tiếp theo/u)).toBeVisible();
  await expect(page.locator(".glist .lvd")).toHaveAttribute(
    "aria-label",
    "Cấp nhớ 1 trên 5",
  );
  expect((await study(page)).grammar[0]?.lv).toBe(1);

  // Two days later.
  await page.clock.setFixedTime(Date.now() + 2 * 864e5);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Ôn 1 cấu trúc" }),
  ).toBeVisible();
  await menu(page, "Luyện tập").click();
  await expect(page.getByText("1 cấu trúc ngữ pháp đến hạn ôn")).toBeVisible();

  // Deleting the structure removes its progress too.
  await menu(page, "Ngữ pháp").click();
  await page.getByRole("link", { name: new RegExp(TERM, "u") }).click();
  await page.getByRole("button", { name: "Xóa", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Xóa", exact: true })
    .click();
  await expect(page.getByText("Chưa có ngữ pháp nào")).toBeVisible();
  await expect.poll(async () => (await study(page)).grammar.length).toBe(0);
});

test("words are practised in their own sentence, and linked from the word", async ({
  page,
}) => {
  await prepare(page);
  await page.goto("/#/bo");
  await page.getByRole("link", { name: /Từ của tôi/u }).click();
  await page.getByRole("button", { name: /^borrow/u }).click();
  await page.getByText(/^Cấu trúc ngữ pháp luyện cùng/u).click();
  await saved(page, () =>
    page.getByRole("checkbox", { name: new RegExp(TERM, "u") }).check(),
  );
  await page.keyboard.press("Escape");

  await page.goto("/#/luyen");
  await page.getByRole("button", { name: /^Điền chỗ trống/u }).click();
  await expect(page.locator(".sent")).toHaveText("May I _____ your umbrella?");
  await page.getByLabel("Câu trả lời").fill("borrow");
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(page.getByText(`Tính luôn cho: ${TERM}`)).toBeVisible();
  await saved(page, () =>
    page.getByRole("button", { name: "Tiếp", exact: true }).click(),
  );
  const data = await study(page);
  expect([data.words[0]?.lv, data.grammar[0]?.lv]).toEqual([1, 1]);
});
