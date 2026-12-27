import { expect, newEmail, saved, signIn, test } from "./support/study";

test("a word no dictionary has offers what other learners saved", async ({
  page,
  browser,
}) => {
  // Letters only: a sentence with a long number is taken for a phone number and not offered.
  const term = `zz${crypto
    .randomUUID()
    .slice(0, 8)
    .replace(/\d/gu, (d) => "ghijklmnop"[+d]!)}`;
  const learner = await browser.newContext();
  await learner.route(/^https:\/\//u, (route) => route.abort());
  const first = await learner.newPage();
  await signIn(first, newEmail());
  await first.goto("/#/them");
  await first.getByLabel("Từ hoặc cụm từ tiếng Anh").fill(term);
  await first.getByLabel(/^Nghĩa tiếng Việt/u).fill("nghĩa của bạn học");
  await first.getByLabel("Loại từ").selectOption("noun");
  await first.getByLabel("Câu ví dụ", { exact: true }).fill(`I like ${term}.`);
  await first.getByLabel("Dịch câu ví dụ").fill("Tôi thích nó.");
  await first.getByLabel("Ghi chú").fill("ghi chú riêng");
  await saved(first, () =>
    first.getByRole("button", { name: "Lưu, nhập từ tiếp" }).click(),
  );
  await learner.close();

  // A machine translation is not a dictionary: it is filled in, and the choice is still offered.
  await page.route("https://api.mymemory.translated.net/**", (route) =>
    route.fulfill({
      json: {
        responseStatus: 200,
        responseData: { translatedText: "máy dịch" },
        matches: [],
      },
    }),
  );
  await signIn(page, newEmail());
  let asked = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/study/shared")) asked++;
  });
  await page.goto("/#/them");
  const word = page.getByLabel("Từ hoặc cụm từ tiếng Anh");
  const meaning = page.locator("#in-vi");
  const example = page.locator("#in-ex");
  const list = page.getByRole("listbox", { name: "Người học khác đã lưu" });

  await word.fill("borrow");
  await expect(meaning).toHaveValue("mượn");
  await expect(page.locator(".otb")).toHaveCount(0);
  expect(asked).toBe(0);

  await word.fill(term);
  await expect(
    page.getByText("Người học khác đã lưu nghĩa và ví dụ"),
  ).toBeVisible();
  await expect(meaning).toHaveValue("máy dịch");
  await page.locator("#ot-vi .otb").click();
  await expect(list).toBeInViewport({ ratio: 1 });
  await list.getByRole("option", { name: "nghĩa của bạn học" }).click();
  await expect(meaning).toHaveValue("nghĩa của bạn học");
  await expect(page.getByLabel("Loại từ")).toHaveValue("noun");
  await expect(list).toBeHidden();

  // Keyboard: an empty field opens its list by itself.
  await example.focus();
  await expect(list).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(example).toHaveValue(`I like ${term}.`);
  await expect(page.locator("#in-exVi")).toHaveValue("Tôi thích nó.");
  await expect(list).toBeHidden();
  await expect(page.locator("#in-note")).toHaveValue("");

  await saved(page, () =>
    page.getByRole("button", { name: "Lưu, nhập từ tiếp" }).click(),
  );
  await expect(page.locator(".otb")).toHaveCount(0);
  await word.fill("borrow");
  await expect(meaning).toHaveValue("mượn");
});
