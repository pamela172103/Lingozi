import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

/* The study app is plain scripts (public/app), so the two pure parts of saving are loaded the way a browser would. */
type Row = { id: string } & Record<string, unknown>;
interface State {
  profile: Record<string, unknown>;
  sets: Row[];
  words: Row[];
}
interface Cloud {
  mergeAll(base: State, mine: State, theirs: State): State;
  changes(base: State, now: State): (Partial<State> & { removedSets?: string[]; removedWords?: string[] }) | null;
}
const W = {} as Cloud;
const nothing = () => undefined;
vm.runInNewContext(readFileSync(resolve("public/app/js/cloud.js"), "utf8"), {
  W,
  window: {},
  document: { addEventListener: nothing },
  addEventListener: nothing,
});

const word = (id: string, extra: object = {}): Row => ({ id, set: "s", vi: "mượn", lv: 0, ok: 0, ...extra });
const state = (
  words: Row[],
  profile: Record<string, unknown> = {},
  sets: Row[] = [{ id: "s", name: "Bộ" }],
): State => ({
  profile,
  sets,
  words,
});
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe("two devices change the same account", () => {
  it("keeps empty folders created concurrently on two devices", () => {
    const base = state([], { folders: [] });
    const mine = state([], { folders: ["Học tập"] });
    const theirs = state([], { folders: ["Đời sống"] });
    expect(plain(W.mergeAll(base, mine, theirs)).profile.folders).toEqual(["Đời sống", "Học tập"]);
  });

  it("keeps the words both added, and both edits of one word", () => {
    const base = state([word("a")]);
    const mine = state([word("a", { lv: 1, ok: 1 }), word("mine")]);
    const theirs = state([word("a", { vi: "vay", ok: 2 }), word("theirs")]);

    const merged = plain(W.mergeAll(base, mine, theirs));

    expect(merged.words.map((w) => w.id)).toEqual(["a", "theirs", "mine"]);
    expect(merged.words[0]).toMatchObject({ vi: "vay", lv: 1, ok: 3 });
  });

  it("lets a deletion win, also for words added to a set the other device deleted", () => {
    const base = state([word("a"), word("b")], {}, [{ id: "s" }, { id: "gone" }]);
    const mine = state([word("b", { lv: 2 }), word("c", { set: "gone" })], {}, [{ id: "s" }, { id: "gone" }]);
    const theirs = state([word("a")], {}, [{ id: "s" }]);

    const merged = W.mergeAll(base, mine, theirs);

    expect(merged.words).toHaveLength(0);
    expect(merged.sets).toHaveLength(1);
  });

  it("adds up coins and answers instead of keeping only one side", () => {
    const run = (t: number) => ({ t, game: "quiz" });
    const base = state([], {
      coins: 100,
      days: { d1: { n: 5 } },
      owned: ["x"],
      history: [run(1)],
      cfg: { goal: 20, secs: 30 },
    });
    const mine = state([], {
      coins: 130,
      days: { d1: { n: 8 } },
      owned: ["x", "y"],
      history: [run(3), run(1)],
      cfg: { goal: 50, secs: 30 },
    });
    const theirs = state([], {
      coins: 50,
      days: { d1: { n: 6 }, d2: { n: 1 } },
      owned: ["x", "z"],
      history: [run(2), run(1)],
      cfg: { goal: 20, secs: 60 },
    });

    expect(plain(W.mergeAll(base, mine, theirs).profile)).toEqual({
      coins: 80,
      days: { d1: { n: 9 }, d2: { n: 1 } },
      owned: ["x", "z", "y"],
      history: [run(3), run(2), run(1)],
      cfg: { goal: 50, secs: 60 },
    });
  });
});

describe("what is sent", () => {
  it("sends only what changed, and nothing when nothing did", () => {
    const base = state([word("a"), word("b")], { coins: 1 });

    expect(W.changes(base, plain(base))).toBeNull();
    expect(plain(W.changes(base, state([word("b", { lv: 1 })], { coins: 1 })))).toEqual({
      words: [word("b", { lv: 1 })],
      removedWords: ["a"],
    });
  });

  it("sends at most 1,000 words at a time", () => {
    const many = Array.from({ length: 1_500 }, (_, i) => word(`w${i}`));
    expect(W.changes(state([]), state(many))?.words).toHaveLength(1_000);
  });
});
