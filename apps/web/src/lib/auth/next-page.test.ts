import { pageAfterSignIn } from "./next-page";

it.each([
  ["", "/"],
  ["?next=/admin", "/admin"],
  ["?next=//evil.example", "/"],
  ["?next=https://evil.example/admin", "/"],
])("goes from %j to %s", (search, page) => {
  window.history.replaceState(null, "", `/auth/login${search}`);
  expect(pageAfterSignIn()).toBe(page);
});
