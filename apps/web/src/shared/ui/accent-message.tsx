import { Fragment, type ReactNode } from "react";

// Translators can place the accent inside a whole sentence in any word order.
// Only this one marker is supported; dictionary copy is never injected as HTML.
export function AccentMessage({ message, accentClassName, decoration }: {
  message: string; accentClassName: string; decoration?: ReactNode;
}) {
  return message.split(/<\/?accent>/).map((part, index) => index % 2
    ? <span key={index} className={accentClassName}>{part}{decoration}</span>
    : <Fragment key={index}>{part}</Fragment>);
}
