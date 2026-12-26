import AxeBuilder from "@axe-core/playwright";

import { codeFromMailpit } from "./support/mailpit";
import {
  expect,
  logIn,
  newEmail,
  PASSWORD,
  register,
  saved,
  signIn,
  test,
} from "./support/study";

// Email and password accounts (ADR 0004, amended 2026-12-26).
test("two people on one computer each see only their own words", async ({
  page,
}) => {
  const [an, binh] = [newEmail(), newEmail()];
  const signOut = async () => {
    await page.goto("/#/toi");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page).toHaveURL(/\/auth\/login$/u);
  };
  await signIn(page, an, "/#/bo");
  await page.getByRole("button", { name: "Tạo bộ mới" }).click();
  await page.getByLabel("Tên bộ từ").fill("Bộ của An");
  await saved(page, () =>
    page.getByRole("button", { name: "Tạo bộ từ", exact: true }).click(),
  );
  await signOut();

  await page.getByRole("link", { name: "Đăng ký" }).click();
  await register(page, binh);
  await expect(page.getByRole("link", { name: "Lingozi" })).toBeVisible();
  await page.goto("/#/bo");
  await expect(
    page.getByRole("heading", { name: "Bộ từ của bạn" }),
  ).toBeVisible();
  await expect(page.getByText("Bộ của An")).toHaveCount(0);
  await signOut();

  await logIn(page, an);
  await expect(page.getByRole("link", { name: "Lingozi" })).toBeVisible();
  await page.goto("/#/bo");
  await expect(page.getByRole("link", { name: /Bộ của An/u })).toBeVisible();
});

test("wrong details are explained and an email cannot be registered twice", async ({
  page,
}) => {
  const email = newEmail();
  await signIn(page, email);
  await page.context().clearCookies();

  await page.goto("/auth/login");
  await logIn(page, email, "not the password");
  await expect(
    page.getByText("Email hoặc mật khẩu không đúng."),
  ).toBeVisible();

  await page.getByRole("link", { name: "Đăng ký" }).click();
  await register(page, email, "another secret 8");
  await expect(page.getByText("Email này đã có tài khoản.")).toBeVisible();
  await register(page, newEmail(), "12345678");
  await expect(page.getByText("Mật khẩu này quá dễ đoán.")).toBeVisible();
});

test("a forgotten password is replaced with the emailed code", async ({
  page,
}) => {
  const email = newEmail();
  await signIn(page, email);
  await page.context().clearCookies();

  await page.goto("/auth/login");
  await page.getByRole("link", { name: "Quên mật khẩu?" }).click();
  await expect(
    page.getByRole("heading", { name: "Quên mật khẩu" }),
  ).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Gửi mã" }).click();
  await page.getByLabel("Mã 6 số").fill(await codeFromMailpit(email));
  await page.getByLabel("Mật khẩu mới").fill("brand new secret");
  await page.getByRole("button", { name: "Đặt mật khẩu" }).click();
  await expect(page.getByRole("link", { name: "Lingozi" })).toBeVisible();

  await page.context().clearCookies();
  await page.goto("/auth/login");
  await logIn(page, email);
  await expect(
    page.getByText("Email hoặc mật khẩu không đúng."),
  ).toBeVisible();
  await logIn(page, email, "brand new secret");
  await expect(page.getByRole("link", { name: "Lingozi" })).toBeVisible();
});

test("the password is changed in the app without being signed out", async ({
  page,
}) => {
  const email = newEmail();
  await signIn(page, email, "/#/toi");
  const change = async (current: string) => {
    await page.getByLabel("Mật khẩu hiện tại").fill(current);
    await page.getByLabel(/^Mật khẩu mới/u).fill("changed secret 9");
    await page.getByLabel("Nhập lại mật khẩu mới").fill("changed secret 9");
    await page.getByRole("button", { name: "Lưu mật khẩu" }).click();
  };
  await page.getByRole("button", { name: "Mật khẩu", exact: true }).click();
  await change("not the password");
  await expect(page.getByText("Mật khẩu hiện tại không đúng.")).toBeVisible();
  await change(PASSWORD);
  await expect(page.getByText("Đã lưu mật khẩu")).toBeVisible();
  await page.reload();
  await expect(page.getByText(`Đang đăng nhập bằng ${email}`)).toBeVisible();

  await page.context().clearCookies();
  await page.goto("/auth/login");
  await logIn(page, email, "changed secret 9");
  await expect(page.getByRole("link", { name: "Lingozi" })).toBeVisible();
});

for (const path of ["/auth/login", "/auth/register", "/auth/forgot"])
  test(`${path} is usable: errors, accessibility, no sideways scrolling`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.locator("form button[type=submit]").click();
    await expect(page.getByText("Email không đúng định dạng.")).toBeVisible();
    await expect(page.getByLabel("Email")).toBeFocused();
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
  });
