"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function Disclosure({ label, trigger, children, className, triggerClass, panelClass }: {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
  triggerClass: string;
  panelClass: string;
}) {
  const root = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (root.current?.open && event.target instanceof Node && !root.current.contains(event.target)) {
        root.current.open = false;
      }
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  return (
    <details ref={root} name="shell-disclosure" className={className}
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={event => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}>
      <summary aria-label={label} className={`cursor-pointer list-none [&::-webkit-details-marker]:hidden ${triggerClass}`}>{trigger}</summary>
      <div className={`oi-panel ${panelClass}`} onClick={event => {
        if (event.target instanceof Element && event.target.closest("a") && root.current) root.current.open = false;
      }}>{children}</div>
    </details>
  );
}
