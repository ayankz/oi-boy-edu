import { getTranslations } from "@/shared/i18n/index.server";
import { requirePageSession } from "@/server/auth/session";
import { ApplicationShell } from "@/widgets/application-shell";

export const runtime = "nodejs";

export default async function CoursesLayout({ children }: LayoutProps<"/courses">) {
  const session = await requirePageSession();
  const t = await getTranslations();
  return <ApplicationShell section="Courses" userLabel={session.name || session.email || t("Account")}>{children}</ApplicationShell>;
}
