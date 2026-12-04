import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function getSession() {
  return (await cookies()).get("visual-session")?.value === "fixture"
    ? { uid: "visual-fixture", name: "Alex Student", email: "student@example.test" }
    : null;
}

export async function requirePageSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}
