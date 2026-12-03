import "server-only";
import sanitizeHtml from "sanitize-html";

export function WordPressTitle({ html }: { html: string }) {
  const title = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} });
  return <span dangerouslySetInnerHTML={{ __html: title }} />;
}

export function WordPressContent({ html }: { html: string }) {
  const content = sanitizeHtml(html);
  if (!content.trim()) return null;

  return (
    <div
      className="space-y-2 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}
