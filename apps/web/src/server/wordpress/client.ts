import "server-only";
import { z } from "zod";
import { CourseSchema, LessonSchema, ModuleSchema } from "@/server/wordpress/schemas";

export type { Course, Lesson, Module } from "@/server/wordpress/schemas";

type Collection = "courses" | "modules" | "lessons";

export class LessonUnavailableError extends Error {
  constructor(readonly moduleId: unknown) {
    super("Lesson temporarily unavailable");
    this.name = "LessonUnavailableError";
  }
}

function parseLesson<T>(post: unknown, schema: z.ZodType<T>) {
  const result = schema.safeParse(post);
  if (!result.success) {
    const identity = z.object({ id: z.number(), slug: z.string() }).safeParse(post);
    for (const issue of result.error.issues) {
      console.error(JSON.stringify({
        event: "wordpress.lesson.invalid",
        lessonId: identity.success ? identity.data.id : null,
        slug: identity.success ? identity.data.slug : null,
        field: issue.path.join("."),
        code: issue.code,
        // Union diagnostics can embed content. Log only the schema's safe summary.
        reason: issue.message,
      }));
    }
  }
  return result;
}

function collectionUrl(collection: Collection): URL {
  const configuredUrl = process.env.WORDPRESS_API_URL;
  if (!configuredUrl) {
    throw new Error("WORDPRESS_API_URL is not configured");
  }

  const url = URL.parse(configuredUrl);
  if (!url || !["http:", "https:"].includes(url.protocol) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error("WORDPRESS_API_URL must be an HTTP or HTTPS base URL");
  }

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/wp-json/wp/v2/${collection}`;
  url.searchParams.set("status", "publish");
  url.searchParams.set("_fields", collection === "courses"
    ? "id,slug,status,title,content"
    : "id,slug,status,title,content,acf");
  return url;
}

async function fetchPage<T>(url: URL, schema: z.ZodType<T>) {
  const context = `WordPress ${url.pathname} (page ${url.searchParams.get("page") ?? "1"})`;
  const signal = AbortSignal.timeout(10_000);
  const response = await fetch(url.href, {
    redirect: "error",
    signal,
    next: { revalidate: 60 },
  }).catch((cause: unknown) => {
    const message = signal.aborted ? "request timed out" : "request failed";
    throw new Error(`${context}: ${message}`, { cause });
  });

  if (!response.ok) {
    throw new Error(`${context}: HTTP ${response.status}`);
  }

  const body: unknown = await response.json().catch((cause: unknown) => {
    const message = signal.aborted ? "request timed out" : "could not read JSON response";
    throw new Error(`${context}: ${message}`, { cause });
  });
  // A bad collection envelope is an upstream failure, never an empty catalog.
  if (url.pathname.endsWith("/lessons")) {
    if (!Array.isArray(body)) throw new Error(`${context}: invalid response data`);
    const items: T[] = [];
    for (const post of body) {
      const result = parseLesson(post, schema);
      if (result.success) items.push(result.data);
      else if (url.searchParams.has("slug")) {
        const parent = z.object({ acf: z.object({ module: z.number().int().positive() }) }).safeParse(post);
        throw new LessonUnavailableError(parent.success ? parent.data.acf.module : undefined);
      }
    }
    return { items, totalPages: response.headers.get("X-WP-TotalPages") };
  }
  const result = z.array(schema).safeParse(body);
  if (!result.success) {
    throw new Error(`${context}: invalid response data`, { cause: result.error });
  }

  return { items: result.data, totalPages: response.headers.get("X-WP-TotalPages") };
}

async function getCollection<T>(collection: Collection, schema: z.ZodType<T>): Promise<T[]> {
  const url = collectionUrl(collection);
  url.searchParams.set("per_page", "100");
  url.searchParams.set("orderby", "id");
  url.searchParams.set("order", "asc");
  url.searchParams.set("page", "1");

  const firstPage = await fetchPage(url, schema);
  const totalPages = Number(firstPage.totalPages ?? "1");
  if (!Number.isSafeInteger(totalPages) || totalPages < 0) {
    throw new Error(`WordPress ${collection}: invalid X-WP-TotalPages header`);
  }

  const items = firstPage.items;
  for (let page = 2; page <= totalPages; page++) {
    url.searchParams.set("page", String(page));
    const nextPage = await fetchPage(url, schema);
    items.push(...nextPage.items);
  }
  return items;
}

async function getBySlug<T>(
  collection: Collection,
  schema: z.ZodType<T>,
  slug: string,
): Promise<T | null> {
  if (!slug.trim()) return null;

  const url = collectionUrl(collection);
  url.searchParams.set("slug", slug);
  url.searchParams.set("per_page", "1");
  const { items } = await fetchPage(url, schema);
  return items[0] ?? null;
}

function compareOrder(a: { order: number; id: number }, b: { order: number; id: number }) {
  return a.order - b.order || a.id - b.id;
}

export function getCourses() {
  return getCollection("courses", CourseSchema);
}

export function getCourseBySlug(slug: string) {
  return getBySlug("courses", CourseSchema, slug);
}

export async function getModules() {
  return (await getCollection("modules", ModuleSchema)).sort(compareOrder);
}

export async function getModulesByCourseId(courseId: number) {
  const modules = await getModules();
  return modules.filter((module) => module.courseId === courseId);
}

export async function getLessons() {
  return (await getCollection("lessons", LessonSchema)).sort(compareOrder);
}

export async function getLessonsByModuleId(moduleId: number) {
  const lessons = await getLessons();
  return lessons.filter((lesson) => lesson.moduleId === moduleId);
}

export function getLessonBySlug(slug: string) {
  return getBySlug("lessons", LessonSchema, slug);
}
