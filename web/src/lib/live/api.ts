"use client";
import { ApiError, readReply } from "./reply";
import { previewHeaders } from "./preview";

// The browser's side of Sila's API: same origin, the session cookie sent automatically, the CSRF header on writes,
// and a request link's token when the page works from one.

export { ApiError } from "./reply";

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
  return readReply(res.status, res.ok, res.statusText, await res.text()) as T;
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
