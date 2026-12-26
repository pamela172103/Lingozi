/** Where to go after signing in. Only known pages are accepted, so a crafted link cannot send people to another site. */
export function pageAfterSignIn(): "/" | "/admin" {
  return new URLSearchParams(window.location.search).get("next") === "/admin" ? "/admin" : "/";
}
