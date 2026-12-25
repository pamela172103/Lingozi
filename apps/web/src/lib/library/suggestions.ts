import type { SuggestedMeaning } from "./types";

/** Meanings shown at once (US-LIB-09). */
export const MAX_MEANINGS = 5;

/**
 * Meanings to offer for the chosen "Loại từ" (US-LIB-09 AC-06, AC-07). Nothing chosen: all, in the order the API sent.
 * Chosen: meanings of that kind only, plus the user's own untagged ones. When there are none, meanings whose kind the source
 * does not say; never a meaning known to belong to another kind. "Cụm từ" does not narrow the list: sources file a phrase under
 * its function ("give up" is a verb).
 */
export function meaningsFor(meanings: SuggestedMeaning[], partOfSpeech: string): SuggestedMeaning[] {
  let offered = meanings;
  if (partOfSpeech && partOfSpeech !== "Cụm từ") {
    offered = meanings.filter((m) => m.partOfSpeech === partOfSpeech || (m.source === "own" && !m.partOfSpeech));
    if (offered.length === 0) offered = meanings.filter((m) => !m.partOfSpeech);
  }
  const seen = new Set<string>();
  return offered
    .filter(({ text }) => {
      const key = text.toLocaleLowerCase("vi");
      return !seen.has(key) && seen.add(key);
    })
    .slice(0, MAX_MEANINGS);
}
