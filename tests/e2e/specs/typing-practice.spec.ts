import { expect, test } from "@playwright/test";

import { selectCollection } from "./support/collections";
import { codeFromMailpit } from "./support/mailpit";

test("luyện bộ từ cá nhân, chấm trên API và khôi phục bài sau khi tải lại", async ({
  page,
}) => {
  const email = `typing-${crypto.randomUUID()}@example.com`;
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

  await page.goto("/library/vocabulary/new");
  await page.getByLabel(/^Từ/u).fill("paper clip");
  await page.getByLabel(/^Nghĩa/u).fill("kẹp giấy");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Bộ từ" })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await selectCollection(page);
  await page.getByRole("button", { name: "+ Thêm ví dụ" }).click();
  await page.getByLabel("Câu ví dụ").fill("She used a paper clip.");
  await page
    .getByLabel("Nghĩa tiếng Việt")
    .fill("Cô ấy dùng một chiếc kẹp giấy.");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page).toHaveURL(/vocabulary\/[0-9a-f-]{36}(\?saved=1)?$/u);
  await page.goto("/library/collections");
  await page.getByRole("link", { name: "Từ cần học" }).click();
  await expect(
    page.getByRole("button", { name: "Gỡ paper clip khỏi bộ" }),
  ).toBeVisible();

  const menu = page.getByRole("navigation", { name: "Thư viện" });
  await expect(menu.getByRole("link")).toHaveText([
    "Từ vựng",
    "Ngữ pháp",
    "Game",
    "Bộ từ",
  ]);
  await menu.getByRole("link", { name: "Ngữ pháp", exact: true }).click();
  await expect(page).toHaveURL(/\/library\/grammar$/u);
  const game = menu.getByRole("link", { name: "Game", exact: true });
  await game.click();
  await expect(game).toHaveAttribute("aria-current", "page");
  await menu.getByRole("link", { name: "Bộ từ", exact: true }).click();
  await page.getByRole("button", { name: "Tạo bộ từ", exact: true }).click();
  await page.getByLabel("Tên bộ từ").fill("Đồ dùng");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Tạo bộ từ", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "Đồ dùng" })).toBeVisible();
  await page.getByRole("link", { name: "Thêm nhiều từ" }).click();
  await page.getByRole("textbox", { name: "Từ", exact: true }).fill("stapler");
  await page
    .getByRole("textbox", { name: "Nghĩa", exact: true })
    .fill("đồ bấm ghim");
  await page.getByRole("button", { name: "Lưu 1 từ" }).click();
  await expect(page.getByRole("link", { name: "stapler" })).toBeVisible();
  await page.getByRole("button", { name: "Thêm paper clip vào bộ" }).click();
  const remove = page.getByRole("button", { name: "Gỡ paper clip khỏi bộ" });
  await expect(remove).toBeVisible();
  await page.reload();
  await expect(remove).toBeVisible();
  await page.getByRole("link", { name: "Luyện bộ này" }).click();
  const source = page.getByLabel("Nguồn từ vựng");
  await expect(source.locator("option:checked")).toHaveText("Đồ dùng");
  const order = page.getByRole("combobox", { name: "Chế độ luyện" });
  await expect(order).toHaveValue("random");
  await order.selectOption("ordered");
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await expect(page).toHaveURL(/practice\?session=/u);
  await expect(page.getByRole("heading", { name: "kẹp giấy" })).toBeVisible();
  await expect(page.getByText("paper clip", { exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "Xem ví dụ" }).click();
  await expect(
    page.getByText("Ví dụ: She used a ….", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Gợi ý (3)" }).click();
  await expect(page.getByText("Chữ đầu: p…")).toBeVisible();

  await page.reload();
  const answer = page.getByLabel("Đáp án tiếng Anh");
  await expect(answer).toBeFocused();
  await answer.fill(" PAPER CLIP ");
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(page.getByText("Chính xác!")).toBeVisible();
  await page.getByRole("button", { name: "Câu tiếp theo" }).click();
  await expect(
    page.getByRole("heading", { name: "đồ bấm ghim" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Bỏ qua", exact: true }).click();
  await page.getByRole("button", { name: "Xem kết quả" }).click();
  await expect(page.getByText("1/2 câu đúng · 50%")).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Hoàn thành lượt luyện" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Luyện lượt mới" }).click();
  await expect(
    page.getByRole("heading", { name: "Bắt đầu lượt luyện" }),
  ).toBeVisible();
  await expect(source.locator("option:checked")).toHaveText("Đồ dùng");
  await expect(order).toHaveValue("ordered");
  await order.selectOption("random");
  const randomRound = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/practice/typing") &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  expect(await (await randomRound).json()).toMatchObject({
    order: "random",
    total: 2,
  });

  await menu.getByRole("link", { name: "Bộ từ", exact: true }).click();
  await page.getByRole("link", { name: /Đồ dùng/u }).click();
  await page.getByLabel("Tên bộ từ").fill("Đồ dùng học tập");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(
    page.getByRole("heading", { name: "Đồ dùng học tập" }),
  ).toBeVisible();
  await remove.click();
  await expect(
    page.getByRole("button", { name: "Thêm paper clip vào bộ" }),
  ).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Xóa bộ từ" }).click();
  await expect(page).toHaveURL(/\/library\/collections$/u);
  await expect(
    page.getByRole("link", { name: /Đồ dùng học tập/u }),
  ).toHaveCount(0);
  await menu.getByRole("link", { name: "Từ vựng", exact: true }).click();
  await expect(page.getByRole("link", { name: /paper clip/u })).toBeVisible();
});
