import AxeBuilder from "@axe-core/playwright";

import { codeFromMailpit } from "./support/mailpit";
import {
  endSession,
  expect,
  logIn,
  newEmail,
  PASSWORD,
  signIn,
  test,
} from "./support/study";

const ADMIN_PASSWORD = "admin secret 7";

// The admin page (ADR 0010). The API must list these emails in Auth__AdminEmails.
test("an admin finds a learner's account in the statistics", async ({
  page,
  browser,
}, info) => {
  const admin = `admin-${info.project.name}@example.com`;
  const learner = newEmail();
  await signIn(page, learner);
  await endSession(page);

  // The admin account stays from one run to the next. The first time it has no password: a listed email cannot be
  // registered, so the owner proves the mailbox.
  await page.goto("/auth/login");
  await logIn(page, admin, ADMIN_PASSWORD);
  const app = page.getByRole("link", { name: "Lingozi" });
  const refused = page.getByText("Email hoặc mật khẩu không đúng.");
  await expect(app.or(refused)).toBeVisible();
  if (await refused.isVisible()) {
    await page.goto("/auth/forgot");
    await page.getByLabel("Email").fill(admin);
    await page.getByRole("button", { name: "Gửi mã" }).click();
    await page.getByLabel("Mã 6 số").fill(await codeFromMailpit(admin));
    await page.getByLabel("Mật khẩu mới").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: "Đặt mật khẩu" }).click();
    await expect(app).toBeVisible();
  }
  await endSession(page);

  // Signing in from the admin page leads back to it.
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/auth\/login\?next=\/admin$/u);
  await page.getByLabel("Email").fill(admin);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(ADMIN_PASSWORD);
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

  // A blocked learner cannot sign in; an unblocked one can.
  const visitor = await (await browser.newContext()).newPage();
  const signInAsLearner = async () => {
    await visitor.goto("/auth/login");
    await visitor.getByLabel("Email").fill(learner);
    await visitor.getByLabel("Mật khẩu", { exact: true }).fill(PASSWORD);
    await visitor.getByRole("button", { name: "Đăng nhập" }).click();
  };
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: `Khóa tài khoản ${learner}` }).click();
  await dialog.getByRole("button", { name: "Khóa tài khoản" }).click();
  await expect(page.getByText(`Đã khóa ${learner}.`)).toBeVisible();
  await expect(page.getByRole("row", { name: learner })).toContainText(
    "Đã khóa",
  );
  await signInAsLearner();
  await expect(
    visitor.getByText("Tài khoản này đã bị quản trị viên khóa."),
  ).toBeVisible();
  await page
    .getByRole("button", { name: `Mở khóa tài khoản ${learner}` })
    .click();
  await dialog.getByRole("button", { name: "Mở khóa" }).click();
  await expect(page.getByText(`Đã mở khóa ${learner}.`)).toBeVisible();
  await signInAsLearner();
  await expect(visitor).not.toHaveURL(/auth/u);

  // Deleting needs the email typed, and ends the learner's session.
  await page.getByRole("button", { name: `Xóa tài khoản ${learner}` }).click();
  await expect(
    dialog.getByRole("button", { name: "Xóa vĩnh viễn" }),
  ).toBeDisabled();
  await dialog.getByLabel("Nhập lại email").fill(learner);
  const open = await new AxeBuilder({ page }).analyze();
  expect(
    open.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => v.id),
  ).toEqual([]);
  await dialog.getByRole("button", { name: "Xóa vĩnh viễn" }).click();
  await expect(page.getByText("Không có tài khoản nào khớp.")).toBeVisible();
  await visitor.goto("/");
  await expect(visitor).toHaveURL(/\/auth\/login/u);
  await visitor.context().close();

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
