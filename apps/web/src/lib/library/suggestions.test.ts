import { describe, expect, it } from "vitest";

import { meaningsFor } from "./suggestions";
import type { SuggestedMeaning } from "./types";

const from = (
  text: string,
  partOfSpeech: string | null,
  source: "own" | "dictionary" = "dictionary",
): SuggestedMeaning => ({
  text,
  source,
  partOfSpeech,
});
const texts = (meanings: SuggestedMeaning[]) => meanings.map((m) => m.text);

const mouse = [
  from("con chuột", null, "own"),
  from("loài gặm nhấm", "Danh từ"),
  from("rình bắt", null),
  from("đi lén lút", "Động từ"),
];

describe("meaningsFor (US-LIB-09 AC-06, AC-07)", () => {
  it("keeps the API order when no kind is chosen, five at most and without repeats", () => {
    expect(texts(meaningsFor(mouse, ""))).toEqual(["con chuột", "loài gặm nhấm", "rình bắt", "đi lén lút"]);
    const many = ["a", "A", "b", "c", "d", "e", "f"].map((text) => from(text, "Danh từ"));
    expect(texts(meaningsFor(many, ""))).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("offers only the chosen kind and the user's own untagged meanings", () => {
    expect(texts(meaningsFor(mouse, "Danh từ"))).toEqual(["con chuột", "loài gặm nhấm"]);
    expect(texts(meaningsFor(mouse, "Động từ"))).toEqual(["con chuột", "đi lén lút"]);
  });

  it("does not narrow the list for a phrase, which sources file under its function", () => {
    expect(texts(meaningsFor([from("bỏ cuộc", "Động từ")], "Cụm từ"))).toEqual(["bỏ cuộc"]);
  });

  it("falls back to meanings of unknown kind, never to another kind", () => {
    expect(texts(meaningsFor(mouse.slice(1), "Tính từ"))).toEqual(["rình bắt"]);
    expect(meaningsFor([from("đi lén lút", "Động từ")], "Danh từ")).toEqual([]);
  });
});
