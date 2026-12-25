import { redirect } from "next/navigation";

// The library sends signed-out visitors on to /auth/login. The system status page lives at /status.
export default function HomePage() {
  redirect("/library");
}
