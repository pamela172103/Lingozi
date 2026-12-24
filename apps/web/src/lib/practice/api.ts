import { ensureXsrfToken, problemCode } from "@/lib/auth/api";

export const PRACTICE_PATH = "/library/vocabulary/practice";
const API_PATH = "/api/practice/typing";

export type TypingOrder = "random" | "ordered";

export interface RoundQuestion {
  id: string;
  number: number;
  meaning: string;
  partOfSpeech: string | null;
  hasExample: boolean;
}

export interface RoundAnswer {
  id: string;
  number: number;
  meaning: string;
  expected: string;
  submitted: string;
  correct: boolean;
}

export interface TypingRound {
  id: string;
  total: number;
  correct: number;
  question: RoundQuestion | null;
  results: RoundAnswer[];
  collectionId: string | null;
  order: TypingOrder;
}

export interface TypingClue {
  hint: string | null;
  example: string | null;
}

type RequestResult<T> = { data: T } | { error: "expired" | "empty" | "failed" | "unavailable" };

async function request<T>(path: string, body?: object): Promise<RequestResult<T>> {
  try {
    for (const refresh of [false, true]) {
      const token = body ? await ensureXsrfToken(refresh) : null;
      if (body && !token) return { error: "failed" };

      const response = await fetch(path, {
        method: body ? "POST" : "GET",
        cache: "no-store",
        headers: token ? { "Content-Type": "application/json", "X-XSRF-TOKEN": token } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (response.ok) return { data: (await response.json()) as T };
      if (response.status === 401) return { error: "expired" };
      if (response.status === 404 && path === API_PATH) return { error: "unavailable" };
      if (response.status === 422) return { error: "empty" };
      if (body && !refresh && response.status === 400 && (await problemCode(response)) === "ERR-AUTH-400-05") continue;
      break;
    }
  } catch {
    return { error: "failed" };
  }
  return { error: "failed" };
}

export function startTyping(id: string, count: number, collectionId: string | null, order: TypingOrder) {
  return request<TypingRound>(API_PATH, { id, count, collectionId, order });
}

function questionPath(sessionId: string, questionId: string) {
  return `${API_PATH}/${encodeURIComponent(sessionId)}/questions/${encodeURIComponent(questionId)}`;
}

export function checkTyping(sessionId: string, questionId: string, answer: string | null) {
  return request<TypingRound>(questionPath(sessionId, questionId), { answer });
}

export function typingClue(sessionId: string, questionId: string, letters: number) {
  return request<TypingClue>(`${questionPath(sessionId, questionId)}/clue?letters=${letters}`);
}
