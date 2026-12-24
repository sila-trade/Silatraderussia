"use client";
import Link from "next/link";
import { ArrowRight, CircleCheck } from "lucide-react";
import { btnLg, cx } from "../ui";
import { ScreenMini } from "./product-shot";
import { SeaStage } from "./sea";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "./shell";
import type { SceneId } from "@/lib/scenes";

export type Capability = { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; title: string; line: string };
/** one value the party gets, shown on its own screen in Sila, or on an example where no one screen shows it whole */
export type Value = { title: string; line: string; scene?: SceneId; visual?: React.ReactNode };

/**
 * One kind of user's page: what Sila is for them in a line, their main screen, the value they get, each on the screen
 * of theirs that gives it (the owner, 17 December: "the value of each party inside their windows"), what else it gives
 * them, then how their work changes (today, and with Sila: the value first, the owner, 22 December), and the way to
 * start. Every Solutions page has this one
 * shape.
 */
export function SolutionPage({ title, sub, scene, visual, values = [], items, action, end, compare }: {
  title: string; sub: string; scene?: SceneId; values?: Value[]; items: Capability[];
  /** an example in place of the main screen, where no one screen shows the point whole */
  visual?: React.ReactNode;
  /** the page's button: where it goes and what it says */
  action: { href: string; label: string };
  /** the closing band's title and line */
  end: { title: string; sub: string };
  /** how the work goes today, and with Sila: what it is today, the gain in a few words, and how Sila brings it */
  compare?: [string, string, string][];
}) {
  const tx = useTx();
  const today = tx("Today", "Сегодня"), withSila = tx("With Sila", "С Sila");
  return (
    <SitePage>
      <PageHero title={title} sub={sub}
        actions={<Link href={action.href} className={btnLg.primary}>{action.label}<ArrowRight className="size-4" /></Link>}
        visual={visual ?? (scene && <ScreenMini scene={scene} priority />)} />
      <Section tone="white" title={tx("What Sila gives you", "Что Sila даёт вам")}>
        {values.length > 0 && (
          <div className="mb-16 space-y-16 sm:mb-24 sm:space-y-24">
            {values.map((v, i) => (
              <div key={v.title} className={cx("grid grid-cols-1 items-center gap-6 lg:gap-14", i % 2 === 1 ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]" : "lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]")}>
                <div className={cx(i % 2 === 1 && "lg:order-2")}>
                  <h3 className="hx-3 text-fg">{v.title}</h3>
                  <p className="mt-3 text-body text-muted">{v.line}</p>
                </div>
                {/* the window on the sea, alternating sides (the Sea horizon direction) */}
                <SeaStage side={i % 2 === 1 ? "start" : "end"} className={cx(i % 2 === 1 && "lg:order-1")}>
                  {v.visual ?? (v.scene && <ScreenMini scene={v.scene} />)}
                </SeaStage>
              </div>
            ))}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => <Card key={it.title} icon={it.icon} title={it.title}>{it.line}</Card>)}
        </div>
      </Section>
      {compare && (
        // the change as a gain (the owner, 21 December: "you underemphasize transformation"): today in a quiet column, and
        // with Sila the gain in bold over how Sila brings it, on a tinted column of its own
        <Section tone="plain" title={tx("How it changes", "Что меняется")}>
          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            <div className="hidden grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] border-b border-line text-small font-semibold md:grid">
              <div className="px-6 py-3.5 text-muted">{today}</div>
              <div className="border-s border-line bg-[#f4f8fd] px-6 py-3.5 text-sea-600">{withSila}</div>
            </div>
            <ul className="divide-y divide-line">
              {compare.map(([was, gain, how]) => (
                <li key={was} className="grid grid-cols-1 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                  <div className="px-5 pb-3 pt-4 sm:px-6 md:py-5">
                    <span className="mb-1 block text-caption font-medium text-faint md:hidden">{today}</span>
                    <span className="block text-small text-muted">{was}</span>
                  </div>
                  <div className="flex gap-3 bg-[#f4f8fd] px-5 py-4 sm:px-6 md:border-s md:border-line md:py-5">
                    <CircleCheck className="mt-0.5 size-[18px] shrink-0 text-sea-600" strokeWidth={2} />
                    <div className="min-w-0">
                      <span className="block text-[16px] font-semibold leading-snug text-fg sm:text-[17px]">{gain}</span>
                      <span className="mt-1 block text-small text-muted">{how}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      )}
      <CtaBand title={end.title} sub={end.sub} primary={action} />
    </SitePage>
  );
}
