import { authRequest } from "./api";

const problem = (status: number, code?: string, extra: object = {}, headers: HeadersInit = {}) =>
  new Response(JSON.stringify({ code, ...extra }), { status, headers });
const done = () => new Response(null, { status: 204 });

function mockApi(...answers: Response[]) {
  const calls: { url: string; init?: RequestInit }[] = [];
  let token = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url === "/api/auth/antiforgery") {
        document.cookie = `XSRF-TOKEN=token%2B${++token}; path=/`;
        return done();
      }
      return answers.shift()!;
    }),
  );
  return calls;
}
const tokenOf = (call: { init?: RequestInit }) => (call.init?.headers as Record<string, string>)["X-XSRF-TOKEN"];

describe("authRequest", () => {
  beforeEach(() => {
    document.cookie = "XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("gets an antiforgery token first, then posts the form", async () => {
    const calls = mockApi(done());

    expect(await authRequest("login", { email: "an@example.com", password: "secret-12" })).toBeNull();

    expect(calls.map((c) => c.url)).toEqual(["/api/auth/antiforgery", "/api/auth/login"]);
    expect(tokenOf(calls[1]!)).toBe("token+1");
    expect(JSON.parse(String(calls[1]!.init?.body))).toEqual({ email: "an@example.com", password: "secret-12" });
  });

  it("takes a fresh token once when the old one is refused, and only once", async () => {
    document.cookie = "XSRF-TOKEN=old; path=/";
    const calls = mockApi(problem(400, "ERR-AUTH-400-05"), problem(400, "ERR-AUTH-400-05"));

    expect((await authRequest("login", {}))?.error).toBe("session");
    expect(calls.map((c) => c.url)).toEqual(["/api/auth/login", "/api/auth/antiforgery", "/api/auth/login"]);
  });

  it.each([
    [401, "ERR-AUTH-401-03", "wrongCredentials"],
    [409, "ERR-AUTH-409-03", "emailTaken"],
    [503, "ERR-AUTH-503-01", "emailUnavailable"],
    [500, undefined, "network"],
  ])("explains %i %s", async (status, code, error) => {
    mockApi(problem(status, code));
    expect((await authRequest("register", {}))?.error).toBe(error);
  });

  it("tells how long a locked account has to wait, in whole minutes", async () => {
    mockApi(problem(403, "ERR-AUTH-403-03", {}, { "Retry-After": "899" }));
    expect(await authRequest("login", {})).toMatchObject({ error: "accountLocked", minutes: 15 });
  });

  it("waits for a server that is starting and then goes on", async () => {
    vi.useFakeTimers();
    mockApi(problem(502), problem(503), done());
    const onStarting = vi.fn();

    const result = authRequest("login", {}, onStarting);
    await vi.advanceTimersByTimeAsync(6_100);

    expect(await result).toBeNull();
    expect(onStarting).toHaveBeenCalledTimes(2);
  });

  it("gives up on a server that never starts", async () => {
    vi.useFakeTimers();
    mockApi(...Array.from({ length: 60 }, () => problem(502)));
    const result = authRequest("login", {});
    await vi.advanceTimersByTimeAsync(120_000);
    expect((await result)?.error).toBe("network");
  });
});
