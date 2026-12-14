"use client";

import { OiButton } from "@/shared/ui";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="space-y-4 p-6"><h1 className="font-headline text-headline-md">Your study desk is unavailable</h1><p>Please try loading it again.</p><OiButton onClick={reset}>Try Again</OiButton></div>;
}
