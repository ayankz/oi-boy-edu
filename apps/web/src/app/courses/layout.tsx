export const runtime = "nodejs";

export default function CoursesLayout({ children }: LayoutProps<"/courses">) {
  return <main className="mx-auto w-full max-w-3xl space-y-4 p-4">{children}</main>;
}
