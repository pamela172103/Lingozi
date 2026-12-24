import { expect, type Page } from "@playwright/test";

export async function createCollection(
  page: Page,
  token: string,
  name: string,
) {
  const id = crypto.randomUUID();
  const response = await page.request.post("/api/library/collections", {
    headers: { "X-XSRF-TOKEN": token },
    data: { id, name },
  });
  expect(response.status()).toBe(204);
  return id;
}

export async function selectCollection(page: Page) {
  const collection = page.getByRole("combobox", { name: "Bộ từ" });
  const option = collection.getByRole("option", {
    name: "Từ cần học",
    exact: true,
  });
  await expect(collection).toBeVisible();
  const dialog = page.getByRole("dialog", { name: "Tạo bộ từ" });
  await expect(dialog).toHaveCount(0);
  if (!(await option.count())) {
    await page.getByRole("button", { name: "Tạo mới", exact: true }).click();
    await dialog.getByLabel("Tên bộ từ").fill("Từ cần học");
    await dialog
      .getByRole("button", { name: "Tạo bộ từ", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    await expect(collection.locator("option:checked")).toHaveText("Từ cần học");
  }
  await expect(option).toHaveCount(1);
  await collection.selectOption({ label: "Từ cần học" });
}
