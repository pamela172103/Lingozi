import { ensureXsrfToken, problemCode } from "@/lib/auth/api";

export const COLLECTIONS_PATH = "/library/collections";
export const COLLECTIONS_API = "/api/library/collections";

export interface Collection {
  id: string;
  name: string;
  description: string | null;
  count: number;
  version: string;
}

export interface CollectionWord {
  id: string;
  term: string;
  meaning: string | null;
}

export interface CollectionPage {
  items: CollectionWord[];
  page: number;
  totalPages: number;
}

export interface CollectionDetail {
  collection: Collection;
  members: CollectionPage;
  candidates: CollectionPage;
}

export function collectionHref(id: string) {
  return `${COLLECTIONS_PATH}/${encodeURIComponent(id)}`;
}

export function addWordsHref(collectionId?: string) {
  return `${COLLECTIONS_PATH}/add${collectionId ? `?collection=${encodeURIComponent(collectionId)}` : ""}`;
}

export async function writeCollection(
  method: "POST" | "PUT" | "DELETE",
  suffix: string,
  body?: object,
): Promise<"saved" | "duplicate" | "stale" | "expired" | "missing" | "failed"> {
  try {
    for (const refresh of [false, true]) {
      const token = await ensureXsrfToken(refresh);
      if (!token) return "failed";
      const response = await fetch(COLLECTIONS_API + suffix, {
        method,
        headers: { "X-XSRF-TOKEN": token, ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (response.ok) return "saved";
      if (response.status === 401) return "expired";
      if (response.status === 404) return "missing";
      const code = await problemCode(response);
      if (code === "ERR-ORG-409-01") return "duplicate";
      if (code === "ERR-ORG-409-02") return "stale";
      if (code !== "ERR-AUTH-400-05") break;
    }
  } catch {
    return "failed";
  }
  return "failed";
}
