import "server-only";
import sanitizeHtml from "sanitize-html";
import { decodeHTML } from "entities";

export function wordpressTitleText(html: string) {
  return decodeHTML(sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }));
}
