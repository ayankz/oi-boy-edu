import { requirePageSession } from "@/server/auth/session";
import { ApplicationShell } from "@/widgets/application-shell";

export const runtime = "nodejs";

export default async function CoursesLayout({ children }: LayoutProps<"/courses">) {
  const session = await requirePageSession();
  return <ApplicationShell section="Courses" userLabel={session.name || session.email || "Account"}>{children}</ApplicationShell>;
}
