import { expect, test as base, type Page } from "@playwright/test";

import { codeFromMailpit } from "./mailpit";

/** Tests never reach outside services: fonts, dictionaries and translators are cut off. */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/^https:\/\//u, (route) => route.abort());
    await use(context);
  },
});
export { expect };

export const newEmail = () => `study-${crypto.randomUUID()}@example.com`;

/** Signs in through the real screens. The app sends signed-out visitors to them. */
export async function signIn(page: Page, email: string, path = "/") {
  await page.goto(path);
  await expect(page).toHaveURL(/\/auth\/login$/u);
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
  await expect(page.getByRole("link", { name: "Lingozi" })).toBeVisible();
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
