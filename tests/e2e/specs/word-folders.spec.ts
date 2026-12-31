import { expect, newEmail, saved, signIn, test } from "./support/study";

test("all words and empty folders survive reload, and sets can be grouped", async ({
  page,
}) => {
  await signIn(page, newEmail());
  await page.goto("/#/bo");
  await page.getByRole("link", { name: "Tất cả từ (0)" }).click();
  await expect(
    page.getByText("Bạn chưa có từ nào. Bấm “Thêm từ” để bắt đầu."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Thêm từ", exact: true }).click();
  await page.getByLabel("Từ hoặc cụm từ tiếng Anh").fill("borrow");
  await page.getByLabel(/^Nghĩa tiếng Việt/u).fill("mượn");
  await saved(page, () =>
    page.getByRole("button", { name: "Lưu, nhập từ tiếp" }).click(),
  );
  await page.goto("/#/bo");
  await page.getByRole("button", { name: "Tạo thư mục", exact: true }).click();
  await page.getByLabel("Tên thư mục", { exact: true }).fill("Học tập");
  await saved(page, () =>
    page
      .getByRole("dialog")
      .getByRole("button", { name: "Tạo thư mục", exact: true })
      .click(),
  );
  await page.reload();
  await expect(
    page.getByRole("radio", { name: "Học tập", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tạo thư mục", exact: true }).click();
  await page.getByLabel("Tên thư mục", { exact: true }).fill("Đời sống");
  await page.getByRole("checkbox", { name: "Từ của tôi" }).check();
  await saved(page, () =>
    page
      .getByRole("dialog")
      .getByRole("button", { name: "Tạo thư mục", exact: true })
      .click(),
  );
  await expect(page.getByRole("link", { name: /Từ của tôi/u })).toBeVisible();
  await page.reload();
  await page.getByRole("radio", { name: "Học tập", exact: true }).click();
  await expect(page.getByRole("link", { name: /Từ của tôi/u })).toHaveCount(0);
  await page.getByRole("radio", { name: "Đời sống", exact: true }).click();
  await expect(page.getByRole("link", { name: /Từ của tôi/u })).toBeVisible();
  await page.getByRole("link", { name: "Tất cả từ (1)" }).click();
  await expect(page.getByRole("button", { name: /^borrow/u })).toBeVisible();
  await page
    .getByRole("textbox", { name: "Tìm trong tất cả từ" })
    .fill("không khớp");
  await expect(page.getByText("Không có từ nào khớp.")).toBeVisible();
  await page.getByRole("textbox", { name: "Tìm trong tất cả từ" }).fill("muon");
  await page.getByRole("button", { name: /^borrow/u }).click();
  await expect(page.getByRole("dialog")).toContainText("mượn");
});
