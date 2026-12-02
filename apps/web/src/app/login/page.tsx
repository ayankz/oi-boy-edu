import { redirect } from "next/navigation";
import { getSession } from "@/lib/firebase/session";
import LoginForm from "./login-form";

export const runtime = "nodejs";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return <LoginForm />;
}
