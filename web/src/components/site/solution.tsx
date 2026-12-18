"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { btnLg, cx } from "../ui";
import { ScreenMini } from "./product-shot";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "./shell";
import type { SceneId } from "@/lib/scenes";

export type Capability = { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; title: string; line: string };
/** one value the party gets, shown on its own screen in Sila, or on an example where no one screen shows it whole */
export type Value = { title: string; line: string; scene?: SceneId; visual?: React.ReactNode };

/**
 * One kind of user's page: what Sila is for them in a line, their main screen, how their work changes (today, and with
 * Sila), the value they get, each on the screen of theirs that gives it (the owner, 17 December: "the value of each
 * party inside their windows"), what else Sila does for them, and the way to start. Every Solutions page has this one
 * shape.
 */
export function SolutionPage({ title, sub, points, scene, visual, values = [], items, action, end, compare }: {
  title: string; sub: string; scene?: SceneId; values?: Value[]; items: Capability[];
  /** the value in three lines under the title, to be remembered */
  points?: string[];
  /** an example in place of the main screen, where no one screen shows the point whole */
  visual?: React.ReactNode;
  /** the page's button: where it goes and what it says */
  action: { href: string; label: string };
  /** the closing band's title and line */
  end: { title: string; sub: string };
  /** how the work goes today, and with Sila, a pair per row */
  compare?: [string, string][];
}) {
  const tx = useTx();
  const today = tx("Today", "Сегодня"), withSila = tx("With Sila", "С Sila");
  return (
    <SitePage>
      <PageHero title={title} sub={sub} points={points}
        actions={<Link href={action.href} className={btnLg.primary}>{action.label}<ArrowRight className="size-4" /></Link>}
        visual={visual ?? (scene && <ScreenMini scene={scene} />)} />
      {compare && (
        <Section tone="white" title={tx("How it changes", "Что меняется")}>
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
      <Section tone={compare ? "plain" : "white"} title={tx("What Sila gives you", "Что Sila дает вам")}>
        {values.length > 0 && (
          <div className="mb-14 space-y-14 sm:mb-20 sm:space-y-20">
            {values.map((v, i) => (
              <div key={v.title} className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_1.35fr] md:gap-14">
                <div className={cx(i % 2 === 1 && "md:order-2")}>
                  <h3 className="hx-3 text-fg">{v.title}</h3>
                  <p className="mt-3 text-body text-muted">{v.line}</p>
                </div>
                {v.visual ? <div className={cx(i % 2 === 1 && "md:order-1")}>{v.visual}</div>
                  : v.scene && <ScreenMini scene={v.scene} className={cx(i % 2 === 1 && "md:order-1")} />}
              </div>
            ))}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => <Card key={it.title} icon={it.icon} title={it.title}>{it.line}</Card>)}
        </div>
      </Section>
      <CtaBand title={end.title} sub={end.sub} primary={action} />
    </SitePage>
  );
}
