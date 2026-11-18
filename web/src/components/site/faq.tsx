"use client";
import { type Audience, FAQ, type FaqItem, faqFor } from "@/lib/faq";
import { Faq, More, useSiteL } from "./shell";

/** Questions and answers from lib/faq.ts, for one audience or a given list. */
export function FaqList({ audience, items, n = 5 }: { audience?: Audience; items?: FaqItem[]; n?: number }) {
  const L = useSiteL();
  const list = items ?? (audience ? faqFor(audience, n) : FAQ);
  return (
    <Faq items={list.map((f) => ({
      q: L(f.q),
      a: <><p>{L(f.a)}</p>{f.link && <div className="mt-3"><More href={f.link.href}>{L(f.link.label)}</More></div>}</>,
    }))} />
  );
}
