import "server-only";
import sanitizeHtml from "sanitize-html";
import { wordpressTitleText } from "@/shared/lib/index.server";

export function WordPressTitle({ html }: { html: string }) {
  return <span>{wordpressTitleText(html)}</span>;
}

export function WordPressContent({ html }: { html: string }) {
  const content = sanitizeHtml(html);
  if (!content.trim()) return null;

  return (
    <div
      className="space-y-2 [&_strong]:font-semibold [&_b]:font-semibold [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}
