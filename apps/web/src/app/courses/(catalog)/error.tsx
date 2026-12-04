"use client";

import { OiButton, PaperCard } from "../../../components/ui";

export default function CatalogError({ retry }: { retry: () => void }) {
  return <PaperCard>
    <h1 className="font-headline text-headline-md">Courses unavailable</h1>
    <p role="alert" className="my-3">The course catalog could not be loaded.</p>
    <OiButton onClick={retry}>Try again</OiButton>
  </PaperCard>;
}
