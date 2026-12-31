import { expect, newEmail, saved, signIn, test } from "./support/study";

// The AI answer is a stand-in: tests never reach the real service.
test("a phrase no dictionary has is filled in by AI and says so", async ({
  page,
}) => {
  await page.route("**/api/library/suggestions?*", (route) =>
    route.fulfill({ json: { aiEnabled: true, meanings: [], examples: [] } }),
  );
  await page.route("https://api.dictionaryapi.dev/**", (route) =>
    route.fulfill({ status: 404, json: {} }),
  );
  const asked: unknown[] = [];
  await page.route("**/api/library/suggestions/ai", (route) => {
    asked.push(route.request().postDataJSON());
    return route.fulfill({
      json: {
        meaning: "sự giảm nhiệt độ",
        partOfSpeech: "phrase",
        britishIpa: "/ˈtemprətʃə drɒp/",
        americanIpa: "/ˈtemprətʃər drɑːp/",
        example: "The temperature drop made us cold.",
        exampleTranslation: "Nhiệt độ giảm khiến chúng tôi lạnh.",
      },
    });
  });
  await signIn(page, newEmail());
  await page.goto("/#/them");
  const word = page.getByLabel("Từ hoặc cụm từ tiếng Anh");
  await word.fill("temperature drop");
  await expect(page.getByText("Nghĩa do AI soạn.")).toBeVisible();
  await expect(page.locator("#in-vi")).toHaveValue("sự giảm nhiệt độ");
  await expect(page.locator("#in-ipa")).toHaveValue("/ˈtemprətʃər drɑːp/");
  await expect(page.locator("#in-pos")).toHaveValue("phrase");
  await expect(page.locator("#in-ex")).toHaveValue(
    "The temperature drop made us cold.",
  );
  await expect(page.locator("#in-exVi")).toHaveValue(
    "Nhiệt độ giảm khiến chúng tôi lạnh.",
  );
  expect(asked).toEqual([{ term: "temperature drop" }]);
  await saved(page, () =>
    page.getByRole("button", { name: "Lưu, nhập từ tiếp" }).click(),
  );
});
