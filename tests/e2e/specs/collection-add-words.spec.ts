import { expect, test } from "@playwright/test";

import { codeFromMailpit } from "./support/mailpit";

test("create a collection while entering words and save the complete batch", async ({
  page,
}) => {
  const email = `batch-${crypto.randomUUID()}@example.com`;
  await page.goto("/auth/login");
  await page.getByRole("button", { name: "Tiếp tục với email" }).click();
  await page.getByLabel(/Email/u).fill(email);
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(page).toHaveURL(/\/auth\/code\?email=/u);
  const code =
    new URL(page.url()).searchParams.get("mode") === "development"
      ? "123456"
      : await codeFromMailpit(email);
  const cells = page
    .getByRole("group", { name: "Mã đăng nhập 6 số" })
    .locator("input");
  for (let index = 0; index < 6; index++)
    await cells.nth(index).fill(code[index]!);
  await expect(page).toHaveURL(/\/library\/vocabulary$/u);
  await page
    .getByRole("navigation", { name: "Thư viện" })
    .getByRole("link", { name: "Bộ từ" })
    .click();
  await page.getByRole("link", { name: "Thêm nhiều từ" }).click();

  const first = page.getByRole("group", { name: "Từ 1" });
  await first
    .getByRole("textbox", { name: "Từ", exact: true })
    .fill("boarding pass");
  await first
    .getByRole("textbox", { name: "Nghĩa", exact: true })
    .fill("thẻ lên máy bay");
  await page.getByRole("button", { name: "Lưu 1 từ" }).click();
  const destination = page.getByRole("combobox", { name: "Thêm vào bộ từ" });
  await expect(destination).toHaveAttribute("aria-invalid", "true");

  const createNew = page.getByRole("button", { name: "Tạo mới", exact: true });
  const dialog = page.getByRole("dialog", { name: "Tạo bộ từ" });
  await expect(dialog).toHaveCount(0);
  await createNew.click();
  await dialog.getByLabel("Tên bộ từ").fill("Tên chưa lưu");
  await dialog.getByRole("button", { name: "Hủy", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(createNew).toBeFocused();
  await createNew.click();
  await expect(dialog.getByLabel("Tên bộ từ")).toHaveValue("");
  await dialog.getByLabel("Tên bộ từ").fill("Sân bay");
  await dialog.getByRole("button", { name: "Tạo bộ từ", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(destination.locator("option:checked")).toHaveText("Sân bay");
  await expect(
    first.getByRole("textbox", { name: "Từ", exact: true }),
  ).toHaveValue("boarding pass");

  await page.getByRole("button", { name: "+ Thêm dòng" }).click();
  const second = page.getByRole("group", { name: "Từ 2" });
  await second
    .getByRole("textbox", { name: "Từ", exact: true })
    .fill("carry-on");
  const meaning = second.getByRole("textbox", { name: "Nghĩa", exact: true });
  await page.getByRole("button", { name: "Lưu 2 từ" }).click();
  await expect(meaning).toHaveAttribute("aria-invalid", "true");
  await meaning.fill("hành lý xách tay");
  await page.getByRole("button", { name: "Lưu 2 từ" }).click();

  await expect(page.getByRole("heading", { name: "Sân bay" })).toBeVisible();
  await expect(page.getByRole("link", { name: "boarding pass" })).toBeVisible();
  await expect(page.getByRole("link", { name: "carry-on" })).toBeVisible();
  await page.getByRole("link", { name: "Thêm nhiều từ" }).click();
  await expect(destination.locator("option:checked")).toHaveText("Sân bay");
  await first.getByRole("textbox", { name: "Từ", exact: true }).fill("runway");
  await first
    .getByRole("textbox", { name: "Nghĩa", exact: true })
    .fill("đường băng");
  await page.getByRole("button", { name: "Lưu 1 từ" }).click();
  await expect(page.getByRole("link", { name: "runway" })).toBeVisible();
  await expect(page.getByRole("link", { name: "boarding pass" })).toBeVisible();
});
