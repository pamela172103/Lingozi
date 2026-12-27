import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import { beforeEach, describe, expect, it } from "vitest";

/* The study app is plain scripts (public/app), so the part without a page is loaded the way a browser would. */
interface Progress {
  id: string;
  lv: number;
  due: number;
  ok: number;
  bad: number;
  words: string[];
}
interface Mistake {
  id: string;
  n: number;
  done: number;
  said: string;
  ans: string;
}
interface Study {
  S: { words: Progress[]; grammar: Progress[]; mistakes: Mistake[]; days: Record<string, { n: number }> };
  changed(): void;
  grammarGap(formula: string, ex: string, words?: string[]): { text: string; ans: string } | null;
  gram(id: string, make?: boolean): Progress;
  link(id: string, word: string, on: boolean): boolean;
  grade(item: object, ok: boolean, both?: object[]): void;
  noteAnswer(item: object, kind: string, ok: boolean, said?: string, gap?: { text: string; ans: string }): void;
  adopt(data: object): void;
  replaceAll(data: object): void;
}

let W: Study;
beforeEach(() => {
  const context = vm.createContext({ TOPICS: [], save: {}, navigator: {}, window: {}, document: {} });
  const source = readFileSync(resolve("public/app/js/store.js"), "utf8");
  W = vm.runInContext(`${source}\nW;`, context) as Study;
  W.changed = () => undefined;
  const word = { set: "s", vi: "mượn", lv: 0, due: 0, ok: 0, bad: 0 };
  W.adopt({ sets: [{ id: "s", name: "Bộ" }], words: [{ ...word, id: "w1", en: "borrow" }], profile: null });
});

describe("the blank of a sentence follows the formula", () => {
  it.each([
    ["S + have/has + V3", "She has lost her key.", "has", "She _____ lost her key."],
    ["used to + V", "I used to smoke a lot.", "used to", "I _____ _____ smoke a lot."],
    ["be going to + V", "They are going to move.", "are going to", "They _____ _____ _____ move."],
    ["If + S + V2, S + would + V", "If I knew, I would tell you.", "would", "If I knew, I _____ tell you."],
    ["S + have + V3", "I've finished it.", "I've", "_____ finished it."],
    ["wish + S + V2", "He wishes he were taller.", "wishes", "He _____ he were taller."],
    ["enjoy", "Nothing here matches at all.", "Nothing", "_____ here matches at all."],
    ["S + V-ing", "Nobody likes waiting outside.", "waiting", "Nobody likes _____ outside."],
  ])("%s", (formula, sentence, answer, text) => {
    expect(W.grammarGap(formula, sentence)).toMatchObject({ ans: answer, text });
  });

  it("falls back to the word practised with the structure", () => {
    expect(W.grammarGap("S + V + O", "Can I borrow something interesting?", ["borrow"])?.ans).toBe("borrow");
  });
});

describe("one answer counts for the word and the structure", () => {
  it("raises both when right, and lowers only the one being practised when wrong", () => {
    W.link("g1", "w1", true);
    const word = W.S.words[0]!;
    W.grade({ gid: "g1" }, true, [word]);
    expect([W.gram("g1").lv, word.lv]).toEqual([1, 1]);
    expect(W.S.days[Object.keys(W.S.days)[0]!]?.n).toBe(1);

    // Not due yet: another right answer does not raise the level again.
    W.grade({ gid: "g1" }, true, [word]);
    expect([W.gram("g1").lv, word.lv, W.gram("g1").ok]).toEqual([1, 1, 2]);

    W.grade({ gid: "g1" }, false, [word]);
    expect([W.gram("g1").lv, word.lv, word.bad]).toEqual([0, 1, 0]);
  });
});

describe("the mistake book", () => {
  const item = {
    gid: "g1",
    en: "Present perfect",
    formula: "have + V3",
    ex: "I have lost it.",
    exVi: "Tôi mất nó rồi.",
  };
  const gap = { text: "I _____ lost it.", ans: "have" };

  it("keeps one line per question, counts repeats and closes it when answered right", () => {
    W.noteAnswer(item, "gap", false, "has", gap);
    W.noteAnswer(item, "gap", false, "had", gap);
    W.noteAnswer(item, "trans", false, "I lost it.");
    expect(W.S.mistakes).toHaveLength(2);
    expect(W.S.mistakes[0]).toMatchObject({ n: 2, said: "had", ans: "have", done: 0 });
    expect(W.S.mistakes[1]?.ans).toBe("I have lost it.");

    W.noteAnswer(item, "gap", true, "", gap);
    expect(W.S.mistakes[0]?.done).toBeGreaterThan(0);
    expect(W.S.mistakes[1]?.done).toBe(0);
    W.noteAnswer(item, "card", false);
    expect(W.S.mistakes).toHaveLength(2);
  });

  it("keeps 300 lines and drops solved ones first", () => {
    W.noteAnswer({ ...item, ex: "open one" }, "trans", false, "x");
    W.noteAnswer({ ...item, ex: "solved one" }, "trans", false, "x");
    W.noteAnswer({ ...item, ex: "solved one" }, "trans", true);
    for (let i = 0; i < 299; i++) W.noteAnswer({ ...item, ex: `sentence ${i}` }, "trans", false, "x");
    expect(W.S.mistakes).toHaveLength(300);
    expect(W.S.mistakes.some((m) => m.ans === "open one")).toBe(true);
    expect(W.S.mistakes.some((m) => m.ans === "solved one")).toBe(false);
  });

  it("is not lost when an older backup without it is restored", () => {
    W.link("g1", "w1", true);
    W.noteAnswer(item, "gap", false, "has", gap);
    W.replaceAll({ v: 1, sets: [], words: [] });
    expect([W.S.mistakes.length, W.S.grammar.length]).toEqual([1, 1]);
  });
});
