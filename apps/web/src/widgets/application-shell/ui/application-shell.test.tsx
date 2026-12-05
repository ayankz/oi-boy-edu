import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ApplicationShell } from "./application-shell";

describe("authenticated application shell", () => {
  it.each(["Dashboard", "Courses"] as const)("marks %s as current and exposes the existing account actions", section => {
    const html = renderToStaticMarkup(
      <ApplicationShell section={section} userLabel="Sam Lee"><h1>Page content</h1></ApplicationShell>
    );
    expect(html).toContain('aria-label="Account menu for Sam Lee"');
    expect(html).toContain("Logout All Devices");
    expect(html).toContain('href="#main-content"');
    expect(html).toContain('id="main-content"');
    const current = [...html.matchAll(/<a\b([^>]*aria-current="location"[^>]*)>/g)];
    expect(current.length).toBeGreaterThan(0);
    for (const [, attributes] of current) {
      expect(attributes).toContain(`href="${section === "Dashboard" ? "/" : "/courses"}"`);
    }
    expect(html).not.toMatch(/href="\/(?:practice|progress|profile)"/);
  });
});
