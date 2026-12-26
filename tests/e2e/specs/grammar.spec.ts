import { expect, menu, newEmail, signIn, test } from "./support/study";

// Grammar of the earlier Lingozi library (US-LIB-01 to 06) inside the study app.
test("grammar is added, found, edited and deleted", async ({ page }) => {
  await signIn(page, newEmail());
  await menu(page, "Ngữ pháp").click();
  await page.getByRole("link", { name: "Thêm ngữ pháp đầu tiên" }).click();

  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Vui lòng nhập tên cấu trúc.")).toBeVisible();
  await expect(page.getByText("Vui lòng nhập công thức.")).toBeVisible();

  await page.getByLabel(/^Tên cấu trúc/u).fill("Present perfect");
  await page.getByLabel(/^Công thức/u).fill("have/has + V3");
  await page.getByLabel("Ý nghĩa").fill("Việc đã xảy ra\nvà còn liên quan");
  await page.getByRole("button", { name: "Thêm ví dụ" }).click();
  await page.getByLabel("Câu ví dụ 1").fill("I have lost my <key>.");
  await page.getByLabel("Nghĩa tiếng Việt").fill("Tôi mất chìa khóa rồi.");
  await page.getByLabel("Ghi chú").fill("since, for");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Present perfect" }),
  ).toBeVisible();

  await page.reload();
  await expect(page.getByText("I have lost my <key>.")).toBeVisible();
  await expect(page.getByText("Tôi mất chìa khóa rồi.")).toBeVisible();
  await page.getByRole("link", { name: "Sửa" }).click();
  await page.getByLabel(/^Công thức/u).fill("S + have/has + V3");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.locator(".formula")).toHaveText("S + have/has + V3");

  await page.goto("/#/nguphap");
  await expect(
    page.getByRole("link", { name: /Present perfect/u }),
  ).toContainText("S + have/has + V3");
  await page.getByRole("link", { name: /Present perfect/u }).click();
  await page.getByRole("button", { name: "Xóa", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Xóa", exact: true })
    .click();
  await expect(page.getByText("Chưa có ngữ pháp nào")).toBeVisible();
});

test("a repeated name is pointed out, and an unfinished form is kept while looking around", async ({
  page,
}) => {
  await signIn(page, newEmail(), "/#/nguphap/them");
  const fill = async (term: string) => {
    await page.getByLabel(/^Tên cấu trúc/u).fill(term);
    await page.getByLabel(/^Công thức/u).fill("used to + V");
  };
  await fill("Used to");
  await menu(page, "Trang chủ").click();
  await expect(
    page.getByRole("heading", { name: "Hôm nay gặp từ nào mới?" }),
  ).toBeVisible();
  await page.goto("/#/nguphap/them");
  await expect(page.getByLabel(/^Tên cấu trúc/u)).toHaveValue("Used to");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Used to" })).toBeVisible();

  await page.goto("/#/nguphap/them");
  await expect(page.getByLabel(/^Tên cấu trúc/u)).toHaveValue("");
  await fill(" used  TO ");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Bạn đã lưu nội dung tương tự");
  await dialog.getByRole("button", { name: "Vẫn tạo mục mới" }).click();
  await expect(page.locator(".formula")).toBeVisible();
  await page.goto("/#/nguphap");
  await expect(page.getByText("2 mục")).toBeVisible();
});

test("an edit based on an old version is refused and what was typed stays readable", async ({
  page,
  context,
}) => {
  await signIn(page, newEmail(), "/#/nguphap/them");
  await page.getByLabel(/^Tên cấu trúc/u).fill("Wish");
  await page.getByLabel(/^Công thức/u).fill("wish + past");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await page.getByRole("link", { name: "Sửa" }).click();
  await expect(page.getByLabel(/^Công thức/u)).toHaveValue("wish + past");

  const second = await context.newPage();
  await second.goto(page.url());
  await second.getByLabel(/^Công thức/u).fill("wish + V2");
  await second.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(second.locator(".formula")).toHaveText("wish + V2");

  await page.getByLabel("Ghi chú").fill("ghi chú của tôi");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(
    page.getByText("Mục này vừa được sửa ở nơi khác."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tải bản mới nhất" }).click();
  await expect(page.getByLabel(/^Công thức/u)).toHaveValue("wish + V2");
  await expect(page.getByText("ghi chú của tôi")).toBeVisible();
});
