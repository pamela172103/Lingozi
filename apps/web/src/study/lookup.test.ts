import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import { beforeEach, describe, expect, it } from "vitest";

/* W.lookup of the study app, with every address answered here. */
interface Found {
  vi: string;
  pos: string;
  ipa: string;
  ex: string;
  exVi: string;
  ai?: string;
  mt?: boolean;
}
interface Study {
  changed(): void;
  api(url: string, method: string, body: unknown): Promise<{ ok: boolean; status: number; data: unknown }>;
  lookup(en: string, wantEx?: boolean): Promise<Found>;
  shared(en: string, found: Found): Promise<unknown>;
}

const entry = {
  meaning: "sự giảm nhiệt độ",
  partOfSpeech: "phrase",
  britishIpa: "/uk/",
  americanIpa: "/us/",
  example: "The temperature drop made us cold.",
  exampleTranslation: "Nhiệt độ giảm khiến chúng tôi lạnh.",
};
const example = { text: "It is a river.", translation: "Đó là dòng sông." };

let W: Study;
let asked: string[];
let suggestions: object;
let ai: { ok: boolean; status: number; data: unknown };

beforeEach(() => {
  asked = [];
  suggestions = { aiEnabled: true, meanings: [], examples: [] };
  ai = { ok: true, status: 200, data: entry };
  const fetch = (url: string) => {
    const name = ["suggestions", "dictionaryapi", "mymemory", "shared"].find((n) => url.includes(n))!;
    asked.push(name);
    const body = {
      suggestions,
      mymemory: { responseStatus: 200, responseData: { translatedText: "máy dịch" } },
      shared: { meanings: [], examples: [] },
    }[name];
    return Promise.resolve({ ok: !!body, status: body ? 200 : 404, json: () => Promise.resolve(body) });
  };
  const context = vm.createContext({
    TOPICS: [],
    save: {},
    navigator: { onLine: true },
    window: {},
    document: { createElement: () => ({ innerHTML: "", get value() { return this.innerHTML; } }) }, // prettier-ignore
    fetch,
    AbortController,
    URLSearchParams,
    setTimeout,
    clearTimeout,
  });
  const source = readFileSync(resolve("public/app/js/store.js"), "utf8");
  W = vm.runInContext(`${source}\nW;`, context) as Study;
  W.changed = () => undefined;
  W.api = () => {
    asked.push("ai");
    return Promise.resolve(ai);
  };
});

describe("entries written by AI", () => {
  it("fill in a word no dictionary has, without a machine translation", async () => {
    const found = await W.lookup("temperature drop");
    expect(found).toMatchObject({
      vi: entry.meaning,
      pos: "phrase",
      ipa: "/us/",
      ex: entry.example,
      exVi: entry.exampleTranslation,
      ai: "vi",
    });
    expect(asked).not.toContain("mymemory");
    await W.shared("temperature drop", found);
    expect(asked).toContain("shared");
    asked = [];
    expect(await W.lookup("temperature drop")).toMatchObject({ vi: entry.meaning, ai: "vi" });
    expect(asked).toEqual([]);
  });

  it("add only the example when the dictionary has the meaning", async () => {
    suggestions = { aiEnabled: true, meanings: [{ text: "dòng sông", source: "langle" }], examples: [] };
    expect(await W.lookup("river")).toMatchObject({ vi: "dòng sông", ex: entry.example, ai: "ex" });
  });

  it("are not asked for when nothing is missing or the server has no AI", async () => {
    suggestions = { aiEnabled: true, meanings: [{ text: "dòng sông", source: "langle" }], examples: [example] };
    expect((await W.lookup("river")).ai).toBeUndefined();
    suggestions = { aiEnabled: false, meanings: [], examples: [] };
    expect(await W.lookup("lake")).toMatchObject({ vi: "máy dịch", mt: true });
    expect(asked).not.toContain("ai");
  });

  it("give way to the machine translation, and are not asked for again after the daily limit", async () => {
    ai = { ok: false, status: 429, data: null };
    expect(await W.lookup("river")).toMatchObject({ vi: "máy dịch", mt: true });
    expect(await W.lookup("lake")).toMatchObject({ vi: "máy dịch", mt: true });
    expect(asked.filter((a) => a === "ai")).toHaveLength(1);
  });
});
