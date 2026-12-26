import AxeBuilder from "@axe-core/playwright";

import { codeFromMailpit } from "./support/mailpit";
import { endSession, expect, newEmail, signIn, test } from "./support/study";

// The admin page (ADR 0010). The API must list these emails in Auth__AdminEmails.
test("an admin finds a learner's account in the statistics", async ({
  page,
}, info) => {
  const admin = `admin-${info.project.name}@example.com`;
  const learner = newEmail();
  await signIn(page, learner);
  await endSession(page);

  // A listed email cannot be registered, so the owner proves the mailbox.
  await page.goto("/auth/forgot");
  await page.getByLabel("Email").fill(admin);
  await page.getByRole("button", { name: "Gửi mã" }).click();
  await page.getByLabel("Mã 6 số").fill(await codeFromMailpit(admin));
  await page.getByLabel("Mật khẩu mới").fill("admin secret 7");
  await page.getByRole("button", { name: "Đặt mật khẩu" }).click();
  await expect(page.getByRole("link", { name: "Lingozi" })).toBeVisible();
  await endSession(page);

  // Signing in from the admin page leads back to it.
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/auth\/login\?next=\/admin$/u);
  await page.getByLabel("Email").fill(admin);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("admin secret 7");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/\/admin$/u);
  await expect(page.getByText("Tổng tài khoản")).toBeVisible();

  await page.getByLabel("Tìm theo email hoặc tên").fill(learner);
  await expect(page.getByText("1 tài khoản", { exact: true })).toBeVisible();
  await expect(page.getByRole("row", { name: learner })).toContainText(
    "Chưa học",
  );

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.nodes[0]?.html}`),
  ).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);

  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/auth\/login\?next=\/admin$/u);
});

test("a learner cannot open the admin page", async ({ page }) => {
  await signIn(page, newEmail());
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "Bạn không có quyền xem trang này" }),
  ).toBeVisible();
  await expect(page.getByText("Tổng tài khoản")).toHaveCount(0);
});
