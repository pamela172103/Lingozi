import { expect, test } from "@playwright/test";

test.skip(process.env.DEVELOPMENT_LOGIN_E2E !== "1", "Requires Development with AllowAnyDevelopmentCode=true.");

test("signs in with any six digits without Mailpit, then keeps the authenticated session", async ({ page }) => {
  await page.goto("/auth/login");
  await page.getByRole("button", { name: "Tiếp tục với email" }).click();
  await page.getByLabel(/Email/u).fill(`dev-${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(page).toHaveURL(/mode=development/u);
  await expect(page.getByText(/Chế độ phát triển/u)).toContainText("Không gửi email");
  const cells = page.getByRole("group", { name: "Mã đăng nhập 6 số" }).locator("input");
  for (let index = 0; index < 5; index++) await cells.nth(index).fill("9");
  await expect(page.getByRole("button", { name: "Xác nhận", exact: true })).toBeDisabled();
  await cells.nth(5).fill("9");
  await expect(page).toHaveURL(/\/library\/vocabulary$/u);
  await page.reload();
  await expect(page.getByRole("heading", { name: /^Từ vựng/u })).toBeVisible();
  expect((await page.request.get("/api/library/items?kind=word")).status()).toBe(200);
  expect((await page.context().cookies()).some((cookie) => cookie.name === "__Host-lingozi.session" && cookie.httpOnly)).toBeTruthy();
});
