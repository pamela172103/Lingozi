import {
  expect,
  request,
  test,
  type APIRequestContext,
} from "@playwright/test";

import { codeFromMailpit } from "./support/mailpit";

const mongoApi = process.env.MONGO_TEST_API_URL;
test.skip(
  !mongoApi,
  "Requires a MongoDB-backed API with Mailpit and real email codes enabled",
);

async function csrf(api: APIRequestContext) {
  expect((await api.get("/api/auth/antiforgery")).ok()).toBe(true);
  const token = (await api.storageState()).cookies.find(
    ({ name }) => name === "XSRF-TOKEN",
  );
  return { "X-XSRF-TOKEN": decodeURIComponent(token!.value) };
}

async function signIn(baseURL: string) {
  const api = await request.newContext({
    baseURL,
    extraHTTPHeaders:
      process.env.MONGO_TEST_PROXY_HTTPS === "1"
        ? { "X-Forwarded-Proto": "https" }
        : undefined,
  });
  const email = `mongo-smoke-${crypto.randomUUID()}@example.com`;
  const headers = await csrf(api);
  expect(
    (
      await api.post("/api/auth/email-code/request", {
        headers,
        data: { email },
      })
    ).ok(),
  ).toBe(true);
  const code = await codeFromMailpit(email);
  const login = await api.post("/api/auth/email-code/verify", {
    headers,
    data: { email, code },
  });
  expect(login.ok()).toBe(true);
  const authenticatedHeaders = await csrf(api);
  const replay = await api.post("/api/auth/email-code/verify", {
    headers: authenticatedHeaders,
    data: { email, code },
  });
  expect(replay.status()).toBe(400);
  return { api, headers: authenticatedHeaders };
}

test("MongoDB stores real email login, word batches, collections and practice rounds", async () => {
  const owner = await signIn(mongoApi!);
  const other = await signIn(mongoApi!);
  const { api, headers } = owner;
  try {
    const status = await api.get("/api/system/status");
    expect(await status.json()).toMatchObject({
      database: "ok",
      pendingMigrations: 0,
    });

    const collectionId = crypto.randomUUID();
    const name = "Travel";
    const create = () =>
      api.post("/api/library/collections", {
        headers,
        data: { id: collectionId, name },
      });
    expect((await create()).status()).toBe(204);
    expect((await create()).status()).toBe(204);
    expect(
      (
        await other.api.get(`/api/library/collections/${collectionId}`)
      ).status(),
    ).toBe(404);

    const items = [
      {
        clientRequestId: crypto.randomUUID(),
        term: "window",
        meaning: "cửa sổ",
      },
      {
        clientRequestId: crypto.randomUUID(),
        term: "boarding pass",
        meaning: "",
      },
    ];
    const add = () =>
      api.post("/api/library/items/batch", {
        headers,
        data: { collectionId, items },
      });
    expect((await add()).status()).toBe(400);
    const list = () => api.get("/api/library/collections");
    expect(await (await list()).json()).toMatchObject([
      { id: collectionId, count: 0 },
    ]);
    items[1]!.meaning = "thẻ lên máy bay";
    expect((await add()).status()).toBe(204);
    expect((await add()).status()).toBe(204);
    expect(await (await list()).json()).toMatchObject([
      { id: collectionId, count: 2 },
    ]);

    const detail = await api.get(`/api/library/collections/${collectionId}`);
    const word = (await detail.json()).members.items[0];
    expect(word.term).toBe("boarding pass");
    const itemPath = `/api/library/items/${word.id}`;
    const original = await (await api.get(itemPath)).json();
    const payload = {
      kind: "word",
      term: word.term,
      meaning: "thẻ lên tàu bay",
      version: original.version,
    };
    expect((await api.put(itemPath, { headers, data: payload })).status()).toBe(
      200,
    );
    expect((await api.put(itemPath, { headers, data: payload })).status()).toBe(
      409,
    );

    const id = crypto.randomUUID();
    const round = await api.post("/api/practice/typing", {
      headers,
      data: { id, collectionId, count: 2, order: "ordered" },
    });
    expect(round.status()).toBe(200);
    const initial = await round.json();
    expect(initial).toMatchObject({
      order: "ordered",
      total: 2,
      question: { meaning: "thẻ lên tàu bay" },
    });
    const path = `/api/practice/typing/${id}/questions/${initial.question.id}`;
    const answer = await api.post(path, {
      headers,
      data: { answer: word.term },
    });
    expect(await answer.json()).toMatchObject({
      correct: 1,
      question: { meaning: "cửa sổ" },
    });
    expect(
      await (await api.get(`/api/practice/typing/${id}`)).json(),
    ).toMatchObject({ correct: 1, order: "ordered" });
    expect((await other.api.get(`/api/practice/typing/${id}`)).status()).toBe(
      404,
    );

    expect(
      (
        await api.delete(`/api/library/collections/${collectionId}`, {
          headers,
        })
      ).status(),
    ).toBe(204);
    expect((await api.get(itemPath)).status()).toBe(200);
  } finally {
    await Promise.all([api.dispose(), other.api.dispose()]);
  }
});
