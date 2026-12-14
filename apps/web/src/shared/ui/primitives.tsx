import type { ComponentPropsWithoutRef, ComponentPropsWithRef, ReactNode } from "react";
import "./search-input.css";

export function Icon({ name }: { name: "home" | "menu_book" | "menu" | "expand_more" | "search" }) {
  return <span aria-hidden="true" className="material-symbols-outlined text-[1em]">{name}</span>;
}

const buttonStyles = {
  primary: "bg-primary-container text-on-primary-container hover:bg-primary",
  secondary: "border border-on-surface bg-transparent text-on-surface hover:bg-surface-container",
  "secondary-dark": "border border-outline bg-transparent text-inverse-on-surface hover:bg-charcoal-soft",
  google: "border-2 border-on-surface bg-surface-bright text-on-surface hover:bg-surface-container",
  icon: "size-11 rounded-full border border-on-surface bg-surface-bright text-on-surface hover:bg-inverse-surface hover:text-inverse-on-surface",
};

export function OiButton({ variant = "primary", children, className = "", type = "button", ...props }:
  ComponentPropsWithRef<"button"> & { variant?: keyof typeof buttonStyles }) {
  const shape = variant === "icon" ? "" : variant === "google" ? "rounded-md px-4 py-2.5" : "rounded-default px-5 py-2.5";
  return (
    <button type={type} {...props} className={`oi-button inline-flex min-h-11 items-center justify-center gap-2 font-label text-label-lg enabled:active:scale-95 disabled:cursor-not-allowed disabled:bg-surface-container-highest disabled:text-outline disabled:opacity-70 ${buttonStyles[variant]} ${shape} ${className}`}>
      {children}
    </button>
  );
}

export function PaperCard({ children, className = "", ...props }: ComponentPropsWithoutRef<"div">) {
  return <div {...props} className={`rounded-lg border border-outline-variant bg-surface-bright p-gutter-lg text-on-surface ${className}`}>{children}</div>;
}

export function SearchInput({ label, ...props }: Omit<ComponentPropsWithoutRef<"input">, "type"> & { label: string }) {
  return (
    <label className="oi-search-container flex min-h-11 items-center gap-2 rounded-md border border-outline-variant bg-surface-bright px-3 py-2">
      <Icon name="search" /><span className="sr-only">{label}</span>
      <input {...props} type="search" className="oi-search-input min-w-0 flex-1 bg-transparent text-body-md text-on-surface" />
    </label>
  );
}

export function StencilPoster({ children }: { children: ReactNode }) {
  return (
    <div className="on-charcoal charcoal-speckle relative isolate overflow-hidden rounded-lg border border-charcoal-soft bg-inverse-surface p-gutter-xl text-inverse-on-surface">
      {children}
      <svg aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 -z-10" width="180" height="24" viewBox="0 0 180 24">
        <path fill="var(--color-brand-orange)" d="M0 24L24 10L54 18L84 6L114 16L148 4L180 14V24H0Z" />
      </svg>
    </div>
  );
}
