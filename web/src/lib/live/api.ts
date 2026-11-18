"use client";
import type { Bi } from "../i18n";
import { previewHeaders } from "./preview";

// The browser's side of Sila's API: same origin, the session cookie sent automatically, the CSRF header on writes,
// and a request link's token when the page works from one.

export class ApiError extends Error {
  /** `reason`: why the rules refused a command, in both languages (the server's 409) */
  constructor(public status: number, public code: string, message?: string, public reason?: Bi) { super(message ?? code); }
}

let csrf = "";
let link = "";
export const setCsrf = (t: string) => { csrf = t; };
export const setLink = (t: string) => { link = t; };
export const linkToken = () => link;
/** What says who reads: a request link's token, or the desk Sila's admin is viewing (never on the sign-in's own calls). */
export const readHeaders = (path = ""): Record<string, string> => ({ ...(link ? { "x-sila-link": link } : {}), ...(path.startsWith("/api/auth/") ? {} : previewHeaders()) });

export async function api<T = unknown>(method: "GET" | "POST", path: string, body?: unknown, opts: { raw?: BodyInit; type?: string } = {}): Promise<T> {
  const headers: Record<string, string> = readHeaders(path);
  if (method === "POST") headers["x-sila-csrf"] = csrf;
  if (opts.raw) headers["content-type"] = opts.type || "application/octet-stream";
  else if (body !== undefined) headers["content-type"] = "application/json";
  const res = await fetch(path, { method, headers, credentials: "same-origin", cache: "no-store", body: opts.raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const text = await res.text();
  const data = text ? (() => { try { return JSON.parse(text); } catch { return { error: "bad_response", message: text.slice(0, 200) }; } })() : null;
  if (!res.ok) throw new ApiError(res.status, data?.error ?? "error", data?.message ?? data?.error ?? res.statusText, data?.reason?.en && data?.reason?.ar ? data.reason : undefined);
  return data as T;
}

/** A file Sila serves, saved by the browser under `name` (with a request link's token where the page works from one). */
export async function download(path: string, name: string) {
  const res = await fetch(path, { headers: readHeaders(path), credentials: "same-origin", cache: "no-store" });
  if (!res.ok) throw new ApiError(res.status, "download_failed", res.statusText);
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
