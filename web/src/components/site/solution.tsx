"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { btnLg } from "../ui";
import { ScreenMini } from "./product-shot";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "./shell";
import type { SceneId } from "@/lib/scenes";

export type Capability = { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; title: string; line: string };

/**
 * One kind of user's page: what Sila is for them in a line, a small picture of their main screen, how their work
 * changes (today, and with Sila, where the page has it), what Sila does for them (six things, a line each), and the way
 * to start. Every Solutions page has this one shape.
 */
export function SolutionPage({ title, sub, scene, items, action, end, compare }: {
  title: string; sub: string; scene: SceneId; items: Capability[];
  /** the page's button: where it goes and what it says */
  action: { href: string; label: string };
  /** the closing band's title and line */
  end: { title: string; sub: string };
  /** how the work goes today, and with Sila, a pair per row */
  compare?: [string, string][];
}) {
  const tx = useTx();
  const today = tx("Today", "اليوم", "Сегодня"), withSila = tx("With Sila", "مع صلة", "С Sila");
  return (
    <SitePage>
      <PageHero title={title} sub={sub}
        actions={<Link href={action.href} className={btnLg.primary}>{action.label}<ArrowRight className="size-4 rtl:-scale-x-100" /></Link>}
        visual={<ScreenMini scene={scene} />} />
      {compare && (
        <Section tone="white" title={tx("How it changes", "ما الذي يتغير", "Что меняется")}>
          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            <div className="hidden grid-cols-2 border-b border-line bg-ice-50/60 text-small font-semibold md:grid">
              <div className="px-6 py-3 text-muted">{today}</div>
              <div className="border-s border-line px-6 py-3 text-fg">{withSila}</div>
            </div>
            <ul className="divide-y divide-line">
              {compare.map(([was, now]) => (
                <li key={was} className="grid grid-cols-1 md:grid-cols-2">
                  <div className="px-5 pb-2 pt-4 sm:px-6 md:py-4">
                    <span className="mb-0.5 block text-caption font-semibold text-faint md:hidden">{today}</span>
                    <span className="block text-small text-muted">{was}</span>
                  </div>
                  <div className="px-5 pb-4 pt-2 sm:px-6 md:border-s md:border-line md:py-4">
                    <span className="mb-0.5 block text-caption font-semibold text-sea-600 md:hidden">{withSila}</span>
                    <span className="block text-small font-medium text-fg">{now}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      )}
      <Section tone={compare ? "plain" : "white"} title={tx("What Sila does for you", "ما تقدّمه لكم صلة", "Что Sila делает для вас")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => <Card key={it.title} icon={it.icon} title={it.title}>{it.line}</Card>)}
        </div>
      </Section>
      <CtaBand title={end.title} sub={end.sub} primary={action} />
    </SitePage>
  );
}
