import Image from "next/image";
import Link from "next/link";
import { PaperCard } from "../../components/ui";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/firebase/session";
import LoginForm from "./login-form";

export const runtime = "nodejs";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return (
    <div className="paper-speckle relative flex min-h-screen flex-col lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr_auto]">
      <div aria-hidden="true" className="charcoal-speckle absolute inset-y-0 left-0 hidden w-1/2 bg-inverse-surface lg:block">
        <svg className="absolute right-0 h-full w-8 text-background" viewBox="0 0 32 1024" preserveAspectRatio="none">
          <path d="M32 0L18 92L26 188L12 290L24 398L14 510L26 620L10 740L24 860L16 960L32 1024V0Z" fill="currentColor" />
        </svg>
      </div>
      <header className="on-charcoal relative flex items-center justify-between px-4 pt-4 text-inverse-on-surface max-lg:charcoal-speckle max-lg:bg-inverse-surface md:px-6 md:py-4 lg:col-start-1 lg:px-8 lg:pt-8 lg:pr-14">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-headline text-headline-sm lg:flex-col lg:items-start lg:gap-0 lg:text-headline-md lg:leading-none">
          <svg aria-hidden="true" viewBox="0 0 34 22" className="w-6 text-brand-orange lg:ml-6 lg:w-[34px]">
            <path d="M3 18L6 5L14 12L18 3L23 12L30 6L28 19H3Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Oi-Boy<span className="lg:block"> Academy</span></span>
        </Link>
        <span className="text-label-md text-brand-orange md:hidden">Studio</span>
        <span className="hidden text-label-md text-surface-dim md:block lg:hidden">Learn. Grow. Create.</span>
        <span className="hidden rounded border border-outline px-3 py-1 text-label-md text-surface-dim lg:block">Independent Studio</span>
      </header>

      <aside aria-label="Studio artwork" className="relative px-4 pt-3 pb-5 text-inverse-on-surface max-lg:charcoal-speckle max-lg:bg-inverse-surface md:mx-auto md:mt-auto md:grid md:w-[calc(100%-3rem)] md:max-w-[39rem] md:grid-cols-12 md:items-center md:gap-4 md:rounded-lg md:p-4 lg:col-start-1 lg:row-start-2 lg:my-auto lg:flex lg:w-full lg:max-w-none lg:flex-col lg:px-8 lg:pr-14">
        <Image loading="eager" src="/studio-mural.jpg" width={896} height={1200} sizes="(min-width: 1024px) 448px, (min-width: 768px) 250px, 100vw" alt="Urban street art collage illustration" className="h-36 w-full rounded-lg border border-charcoal-soft object-cover md:col-span-5 md:h-40 lg:h-96 lg:max-w-md" />
        <div className="hidden space-y-2 md:col-span-7 md:block lg:w-full lg:max-w-md">
          <h2 className="font-headline text-headline-md lg:hidden">Creative English Studio</h2>
          <h2 className="hidden font-headline text-headline-lg lg:block">Learn. <span className="text-brand-orange">Grow.</span> Create.</h2>
          <p className="text-body-md text-surface-dim lg:hidden">Sign in with Google to jump back into your active courses.</p>
          <p className="hidden text-body-md text-surface-dim lg:block">An expressive English learning space built for curious minds—pick up right where you left off.</p>
        </div>
      </aside>
      <footer className="relative col-start-1 row-start-3 mx-8 mb-8 hidden border-t border-charcoal-soft pt-4 text-label-md text-surface-dim lg:block">Creative English Learning Platform</footer>

      <main className="mx-auto w-full px-4 py-5 md:mb-auto md:max-w-2xl md:p-6 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:my-auto lg:max-w-lg lg:p-8">
        <PaperCard className="flex flex-col gap-4 max-md:p-4 lg:gap-6 lg:p-8">
          <div className="space-y-2">
            <h1 className="font-headline text-display-lg-mobile md:text-headline-lg lg:text-display-lg">
              Step Back <span className="relative inline-block text-primary-container">In!
                <svg aria-hidden="true" className="absolute -bottom-1 left-0 h-2 w-full md:hidden lg:block" viewBox="0 0 70 10" preserveAspectRatio="none">
                  <path d="M2 7C22 2 48 2 68 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="text-body-md text-on-surface-variant lg:hidden">Sign in to continue your English journey.</p>
            <p className="hidden text-body-md text-on-surface-variant lg:block">Sign in to your Oi-Boy Academy studio to continue your lessons.</p>
          </div>
          <LoginForm />
        </PaperCard>
      </main>
    </div>
  );
}
