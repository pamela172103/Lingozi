import { expect, newEmail, signIn, test } from "./support/study";

// The dictionary is a stand-in: tests never reach the real service.
test("the chosen accent decides the phonetics that are filled in, and is kept", async ({
  page,
}) => {
  await signIn(page, newEmail());
  const sound = (text: string, accent: string) => ({
    text,
    audio: `https://example.com/x-${accent}.mp3`,
  });
  await page.route("https://api.dictionaryapi.dev/**", (route) => {
    const word = route.request().url().split("/").at(-1);
    const phonetics =
      word === "borrow"
        ? [sound("/ˈbɑɹoʊ/", "us"), sound("/ˈbɒɹəʊ/", "uk")]
        : [sound("/ˈmʌðəz/", "us")];
    return route.fulfill({ json: [{ word, phonetics, meanings: [] }] });
  });

  await page.goto("/#/them");
  const word = page.getByLabel("Từ hoặc cụm từ tiếng Anh");
  const ipa = page.getByLabel("Phiên âm", { exact: true });
  const accent = page.getByRole("radiogroup");
  await word.fill("borrow");
  await expect(ipa).toHaveValue("/ˈbɑːroʊ/"); // the word list is American
  await accent.getByText("Anh Anh").click();
  await expect(ipa).toHaveValue("/ˈbɒrəʊ/");
  await expect(page.getByLabel(/^Nghĩa tiếng Việt/u)).toHaveValue("mượn");
  await accent.getByText("Anh Mỹ").click();
  await expect(ipa).toHaveValue("/ˈbɑːroʊ/");
  await accent.getByText("Anh Anh").click();
  await expect(ipa).toHaveValue("/ˈbɒrəʊ/");

  // No British phonetics: the American ones stay, and the page says so.
  await word.fill("mother");
  await expect(ipa).toHaveValue("/ˈmʌðər/");
  await expect(
    page.getByText("Chưa có phiên âm Anh Anh cho từ này"),
  ).toBeVisible();

  // What the person typed is never replaced.
  await ipa.fill("/abc/");
  await accent.getByText("Anh Mỹ").click();
  await expect(page.getByText("Đã điền sẵn từ kho của web.")).toBeVisible();
  await expect(ipa).toHaveValue("/abc/");
  await accent.getByText("Anh Anh").click();

  await expect
    .poll(async () => {
      const study = await (await page.request.get("/api/study")).json();
      return study.profile?.cfg?.accent;
    })
    .toBe("en-GB");
  await page.reload();
  await page.goto("/#/toi");
  await expect(page.getByRole("radio", { name: "Anh Anh" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});

test("the other accent is used only when the chosen one is missing", async ({
  page,
}) => {
  // Voices of the device, in an order that would tempt a careless choice.
  await page.addInitScript(() => {
    const state = window as unknown as { langs: string[]; spoken: string[] };
    state.langs = ["en-IN", "en-US", "en-GB"];
    state.spoken = [];
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => state.langs.map((lang) => ({ lang, name: lang })),
        speak: (u: { lang: string }) => state.spoken.push(u.lang),
        cancel: () => undefined,
        speaking: false,
      },
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        lang = "";
      },
    });
  });
  const answer = { ipa: "", americanIpa: "" };
  await page.route("**/api/library/suggestions?*", (route) =>
    route.fulfill({
      json: {
        ipa: answer.ipa ? { value: answer.ipa, source: "dictionary" } : null,
        americanIpa: answer.americanIpa || null,
        meanings: [
          { text: "lịch trình", source: "langle", partOfSpeech: "Danh từ" },
        ],
        examples: [],
      },
    }),
  );
  await page.route("https://api.dictionaryapi.dev/**", (route) =>
    route.fulfill({ status: 404, json: {} }),
  );
  await signIn(page, newEmail());
  await page.goto("/#/them");
  const word = page.getByLabel("Từ hoặc cụm từ tiếng Anh");
  const ipa = page.getByLabel("Phiên âm", { exact: true });
  const accent = page.getByRole("radiogroup");

  Object.assign(answer, { ipa: "/ˈʃɛdjuːl/", americanIpa: "/ˈskɛdʒuːl/" });
  await word.fill("zzschedule");
  await expect(ipa).toHaveValue("/ˈskɛdʒuːl/");
  await accent.getByText("Anh Anh").click();
  await expect(ipa).toHaveValue("/ˈʃɛdjuːl/");

  Object.assign(answer, { ipa: "", americanIpa: "/us/" });
  await word.fill("zzonlyus");
  await expect(ipa).toHaveValue("/us/");
  await expect(page.getByText("Chưa có phiên âm Anh Anh")).toBeVisible();
  Object.assign(answer, { ipa: "/uk/", americanIpa: "" });
  await accent.getByText("Anh Mỹ").click();
  await word.fill("zzonlyuk");
  await expect(ipa).toHaveValue("/uk/");
  await expect(page.getByText("Chưa có phiên âm Anh Mỹ")).toBeVisible();

  const spoken = (langs: string[]) =>
    page.evaluate((l) => {
      const state = window as unknown as { langs: string[]; spoken: string[] };
      state.langs = l;
      state.spoken.length = 0;
      document.querySelector<HTMLElement>("#one .say")!.click();
      return state.spoken[0];
    }, langs);
  expect(await spoken(["en-IN", "en-GB", "en-US"])).toBe("en-US");
  expect(await spoken(["en-IN", "en-GB"])).toBe("en-GB");
  expect(await spoken(["en-IN"])).toBe("en-IN");
  // The word suggestions close here; the button must not move away mid-press.
  await accent.getByText("Anh Anh").click();
  await expect(accent.getByText("Anh Anh")).toBeChecked();
  expect(await spoken(["en-IN", "en-US", "en-GB"])).toBe("en-GB");
  expect(await spoken(["en-IN", "en-US"])).toBe("en-US");
});
