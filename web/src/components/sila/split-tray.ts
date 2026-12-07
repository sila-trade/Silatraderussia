"use client";
import { useSyncExternalStore } from "react";
import type { DocType } from "@/lib/sila/types";

/**
 * The parts of a scan its sender split (autofill.tsx SplitOffer), kept for this visit: one scan of a truck's documents
 * for several buyers is split once, and each part goes to its row on whichever file it belongs to, without downloading
 * and choosing it again (QA RD-07). Kept in this tab only, never sent anywhere until a row takes one.
 */
export type SplitPart = { file: File; up: { name: string; size: number; sha256: string; mime: string }; from: number; to: number; type?: DocType };
let parts: SplitPart[] = [];
const subs = new Set<() => void>();
export function keepParts(xs: SplitPart[]) {
  const fresh = new Set(xs.map((x) => x.up.sha256));
  parts = [...xs, ...parts.filter((p) => !fresh.has(p.up.sha256))].slice(0, 80);
  subs.forEach((f) => f());
}
const none: SplitPart[] = [];
export const useSplitParts = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => parts, () => none);
