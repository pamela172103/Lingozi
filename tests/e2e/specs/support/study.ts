import { expect, test as base, type Page } from "@playwright/test";

/** Tests never reach outside services: fonts, dictionaries and translators are cut off. */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/^https:\/\//u, (route) => route.abort());
    await use(context);
  },
});
export { expect };

export const newEmail = () => `study-${crypto.randomUUID()}@example.com`;

export const PASSWORD = "e2e secret 7";

/** Fills in the registration form. */
export async function register(page: Page, email: string, password = PASSWORD) {
  // "Email" is on every sign-in page: wait for this one, or the earlier page gets the text.
  await expect(page.getByRole("heading", { name: "Đăng ký" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByLabel("Nhập lại mật khẩu").fill(password);
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
}

/** Fills in the sign-in form. */
export async function logIn(page: Page, email: string, password = PASSWORD) {
  // "Email" is on every sign-in page: wait for this one, or the earlier page gets the text.
  await expect(page.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}

/** Creates an account through the real screens. The app sends signed-out visitors to them. */
export async function signIn(page: Page, email: string, path = "/") {
  await page.goto(path);
  await expect(page).toHaveURL(/\/auth\/login$/u);
  await page.getByRole("link", { name: "Đăng ký" }).click();
  await register(page, email);
  await expect(page.getByRole("link", { name: "Lingozi" })).toBeVisible();
}

/** Drops the session. Leaves the app first: it goes to sign-in by itself when a request finds no session. */
export async function endSession(page: Page) {
  await page.goto("about:blank");
  await page.context().clearCookies();
}

/** Runs an action and waits until the server has stored what it changed. */
export async function saved(page: Page, action: () => Promise<unknown>) {
  const response = page.waitForResponse(
    (r) => r.url().endsWith("/api/study/changes") && r.ok(),
  );
  await action();
  await response;
}

/** The visible main menu: at the top on a desktop, at the bottom on a phone. */
export const menu = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Trang chính" })
    .getByRole("link", { name, exact: true });
