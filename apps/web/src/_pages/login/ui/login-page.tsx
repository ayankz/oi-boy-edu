import { getTranslations } from "@/shared/i18n/index.server";
import "./login.css";
import Image from "next/image";
import Link from "next/link";
import { AccentMessage, LanguageSwitcher, PaperCard } from "@/shared/ui";
import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session";
import { LoginForm } from "@/features/authentication";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  const t = await getTranslations();
  return (
    <div className="login-screen min-h-screen flex flex-col bg-background lg:grid lg:grid-cols-12">
      <aside className="hidden lg:flex col-span-6 min-h-screen bg-light-inverse-surface text-light-inverse-on-surface charcoal-speckle p-gutter-xl flex-col justify-between relative overflow-hidden border-r border-charcoal-soft">
        <svg className="absolute top-0 right-0 h-full w-8 pointer-events-none opacity-90" viewBox="0 0 32 1024" fill="none" preserveAspectRatio="none" aria-hidden="true">
          <path d="M32 0L18 92L26 188L12 290L24 398L14 510L26 620L10 740L24 860L16 960L32 1024V0Z" fill="#F4EFEA"></path>
        </svg>
        <div className="relative z-10 flex items-center justify-between pr-6">
          <Link href="/" className="flex flex-col items-start gap-1">
            <svg width="34" height="22" viewBox="0 0 34 22" fill="none" aria-hidden="true" className="ml-6 -mb-1">
              <path d="M3 18L6 5L14 12L18 3L23 12L30 6L28 19H3Z" stroke="#E27122" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"></path>
            </svg>
            <span className="font-logo font-normal text-headline-md text-light-inverse-on-surface leading-none">
              Oi-Boy<br />Academy
            </span>
          </Link>
          <span className="font-label text-label-md px-3 py-1 rounded-default border border-light-outline text-light-surface-dim">
            {t("Independent Studio")}</span>
        </div>
        <div className="relative z-10 my-auto py-gutter-lg pr-6 flex flex-col gap-gutter-md">
          <div className="relative rounded-lg overflow-hidden border border-charcoal-soft bg-paper-warm max-w-md mx-auto w-full">
            <Image loading="eager" decoding="sync" unoptimized src="/studio-mural-kz.jpg" width={1024} height={1024} alt={t("Urban street art collage illustration of a modern Kazakh woman with a braid")} className="w-full h-96 object-cover block" />
          </div>
          <div className="max-w-md mx-auto w-full flex flex-col gap-2">
            <h2 className="font-headline text-headline-lg text-light-inverse-on-surface leading-tight">
              <AccentMessage message={t("Learn. <accent>Grow.</accent> Create.")} accentClassName="text-brand-orange" /></h2>
            <p className="font-body text-body-md text-light-surface-dim text-pretty">
              {t("An expressive learning space built for curious minds—pick up right where you left off.")}</p>
          </div>
        </div>
        <div className="relative z-10 pr-6 flex items-center justify-between border-t border-charcoal-soft pt-gutter-md">
          <span className="font-label text-label-md text-light-surface-dim">
            {t("Creative Learning Platform")}</span>
          <svg width="26" height="18" viewBox="0 0 34 22" fill="none" aria-hidden="true">
            <path d="M3 18L6 5L14 12L18 3L23 12L30 6L28 19H3Z" stroke="#E27122" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"></path>
          </svg>
        </div>
      </aside>
      <header className="md:hidden bg-light-inverse-surface text-light-inverse-on-surface charcoal-speckle px-4 pt-4 pb-5 flex flex-col gap-3 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <svg width="24" height="16" viewBox="0 0 34 22" fill="none" aria-hidden="true">
              <path d="M3 18L6 5L14 12L18 3L23 12L30 6L28 19H3Z" stroke="#E27122" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"></path>
            </svg>
            <span className="font-logo font-normal text-headline-sm text-light-inverse-on-surface">Oi-Boy Academy</span>
          </Link>
          <span className="font-label text-label-md text-brand-orange">{t("Studio")}</span>
        </div>
        <div className="rounded-lg overflow-hidden border border-charcoal-soft bg-paper-warm">
          <Image loading="eager" decoding="sync" unoptimized src="/studio-mural-kz.jpg" width={1024} height={1024} alt={t("Urban street art collage illustration of a modern Kazakh woman with a braid")} className="w-full h-36 object-cover block" />
        </div>
      </header>
      <header className="bg-light-inverse-surface text-light-inverse-on-surface charcoal-speckle px-gutter-lg py-4 hidden md:flex lg:hidden items-center justify-between border-b border-charcoal-soft">
        <Link href="/" className="flex items-center gap-2">
          <svg width="26" height="18" viewBox="0 0 34 22" fill="none" aria-hidden="true">
            <path d="M3 18L6 5L14 12L18 3L23 12L30 6L28 19H3Z" stroke="#E27122" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"></path>
          </svg>
          <span className="font-logo font-normal text-headline-sm text-light-inverse-on-surface">Oi-Boy Academy</span>
        </Link>
        <span className="font-label text-label-md text-light-surface-dim">{t("Learn. Grow. Create.")}</span>
      </header>
      <main className="mx-auto flex w-full flex-1 flex-col gap-4 px-4 py-5 md:max-w-2xl md:items-center md:justify-center md:gap-gutter-lg md:p-gutter-lg lg:col-span-6 lg:min-h-screen lg:max-w-none lg:p-gutter-xl">
        <section aria-label={t("Studio artwork")} className="w-full bg-light-inverse-surface text-light-inverse-on-surface charcoal-speckle rounded-lg p-gutter-md hidden md:grid lg:hidden grid-cols-12 gap-gutter-md items-center relative overflow-hidden">
          <div className="col-span-5 rounded-default overflow-hidden border border-charcoal-soft bg-paper-warm">
            <Image loading="eager" decoding="sync" unoptimized src="/studio-mural-kz.jpg" width={1024} height={1024} alt={t("Urban street art collage illustration of a modern Kazakh woman with a braid")} className="w-full h-40 object-cover block" />
          </div>
          <div className="col-span-7 flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-light-inverse-on-surface">
              {t("Creative Learning Studio")}</h2>
            <p className="font-body text-body-md text-light-surface-dim text-pretty">
              {t("Sign in with Google or your studio email to jump back into your active courses.")}</p>
          </div>
        </section>
        <PaperCard className="relative flex w-full flex-col gap-4 max-md:p-4 lg:max-w-md lg:gap-gutter-lg lg:p-gutter-xl">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="hidden lg:block absolute top-5 right-5">
            <path d="M4 18L12 4M12 20L20 10" stroke="#E27122" strokeWidth="2.4" strokeLinecap="round"></path>
          </svg>
          <div className="flex justify-start"><LanguageSwitcher /></div>
          <header className="flex flex-col gap-1 lg:gap-2">
            <h1 className="font-headline text-display-lg-mobile max-md:leading-tight md:text-headline-lg lg:text-display-lg lg:leading-none">
              <AccentMessage message={t("Step Back <accent>In!</accent>")} accentClassName="relative inline-block text-primary-container" decoration={<><svg className="hidden lg:block absolute -bottom-1.5 left-0 w-full h-2.5" viewBox="0 0 70 10" fill="none" aria-hidden="true" preserveAspectRatio="none">
                  <path d="M2 7C22 2 48 2 68 6" stroke="#BD5700" strokeWidth="3" strokeLinecap="round"></path>
                </svg>
                <svg className="md:hidden absolute -bottom-1 left-0 w-full h-2" viewBox="0 0 60 10" fill="none" aria-hidden="true" preserveAspectRatio="none">
                  <path d="M2 7C18 2 40 2 58 6" stroke="#BD5700" strokeWidth="3" strokeLinecap="round"></path>
                </svg>
              </>} />
            </h1>
            <p className="text-body-md text-on-surface-variant md:hidden">{t("Sign in to continue your learning journey.")}</p>
            <p className="hidden text-body-md text-on-surface-variant md:block lg:hidden">{t("Choose how you want to enter Oi-Boy Academy.")}</p>
            <p className="hidden text-body-md text-on-surface-variant text-pretty lg:block">{t("Sign in to your Oi-Boy Academy studio to continue your lessons.")}</p>
          </header>
          <LoginForm />
          <footer className="border-t border-outline-variant pt-2 text-center text-body-md text-on-surface-variant">
            <span className="md:hidden">{t("New here?")}</span><span className="hidden md:inline">{t("New to Oi-Boy Academy?")}</span>{" "}
            <span role="link" aria-disabled="true" className="ml-1 font-label text-label-lg text-primary">{t("Create an account")}</span>
          </footer>
        </PaperCard>
      </main>
    </div>
  );
}
