"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { useSay } from "@/components/sila/bits";
import { cx, Modal } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { articleName, BODY, bodyName, type Cite, citeText, INSTRUMENT, lawFile, type LawText } from "@/lib/sila/law";
import { adoptedWordingWords, citedWholeWords, itemsWords } from "@/lib/sila/watch-words";
import { L_LAW_UI } from "@/lib/sila/library-ui";

// Citations on the screens that show a rule: the instrument and its articles in words, and on a press, the articles
// themselves as the corpus holds them (web/public/law/<id>.json), with where and when the text was read.

const texts = new Map<string, Promise<LawText | null>>();
/** One instrument's text, read once per page load. */
export function loadLaw(id: string): Promise<LawText | null> {
  const f = lawFile(id);
  if (!f) return Promise.resolve(null);
  if (!texts.has(id)) texts.set(id, fetch(f).then((r) => (r.ok ? (r.json() as Promise<LawText>) : null)).catch(() => null));
  return texts.get(id)!;
}

export function useLaw(id: string | undefined) {
  const [t, setT] = useState<LawText | null | undefined>(undefined);
  useEffect(() => {
    let on = true;
    if (id) loadLaw(id).then((x) => on && setT(x));
    return () => { on = false; };
  }, [id]);
  return t;
}

/** The citations in words, each instrument a link to its articles. */
export function Cites({ cs, className }: { cs?: Cite[]; className?: string }) {
  const { L, lang } = useT();
  const [open, setOpen] = useState<string | null>(null);
  if (!cs?.length) return null;
  const laws = [...new Set(cs.map((c) => c.law))];
  return (
    <span className={cx("text-[12px] text-faint", className)}>
      {laws.map((law, i) => (
        <span key={law}>
          {i > 0 && ("; ")}
          <button type="button" onClick={() => setOpen(law)} className="text-start underline decoration-dotted underline-offset-2 hover:text-accent-text">
            {L(citeText(cs.filter((c) => c.law === law)))}
          </button>
        </span>
      ))}
      {/* the panel goes to the page's body: a citation can sit inside a paragraph */}
      {open && createPortal(<LawView law={open} cs={cs.filter((c) => c.law === open)} onClose={() => setOpen(null)} onOpen={setOpen} />, document.body)}
    </span>
  );
}

/** An instrument's cited articles, verbatim, in a panel. */
export function LawView({ law, cs, onClose, onOpen }: { law: string; cs: Cite[]; onClose: () => void; onOpen?: (law: string) => void }) {
  const { L, lang } = useT();
  const say = useSay();
  const inst = INSTRUMENT[law];
  const text = useLaw(inst && inst.text !== "reference" ? law : undefined);
  const arts = [...new Set(cs.map((c) => c.art).filter(Boolean) as string[])];
  const items = (art: string) => cs.filter((c) => c.art === art && c.item).map((c) => c.item!);
  // the cited articles; an instrument cited as a whole shows in full when short
  const provs = text ? (arts.length ? arts.map((a) => text.provisions.find((p) => p.id === a)).filter(Boolean) as LawText["provisions"] : text.provisions.length <= 8 ? text.provisions : []) : [];
  return (
    <Modal open onClose={onClose} wide title={inst ? L(inst.title) : law}>
      {!inst ? <p className="text-[13px] text-muted">{law}</p> : (
        <div className="space-y-4 text-[13px]">
          <p className="text-muted">{L(BODY[inst.body] ? bodyName(inst.body) : inst.title)}{inst.issued ? ` · ${fmtDate(inst.issued, lang)}` : ""}{inst.status === "superseded" ? ` · ${say(L_LAW_UI.superseded)}` : ""}</p>
          {inst.text === "reference" ? (
            <p className="text-muted">{inst.via ? L(inst.via) : say(L_LAW_UI.silaHoldsNoCopyOf)}</p>
          ) : text === undefined ? <p className="text-muted">{say(L_LAW_UI.loading)}</p>
            : text === null ? <p className="text-muted">{say(L_LAW_UI.theTextCouldnTBe)}</p> : (
              <ol className="space-y-4">
                {provs.map((p) => {
                  const own = p.text[lang], en = p.text.en, ru = p.text.ru;
                  const its = items(p.id);
                  return (
                    <li key={p.id} className="rounded-xl border border-line bg-surface-solid px-4 py-3">
                      <div className="font-semibold">{L(articleName(p.id, law))}{its.length ? <span className="font-normal text-muted"> · {say(itemsWords(its))}</span> : null}</div>
                      {p.chapter && <div className="text-[12px] text-faint">{p.chapter}</div>}
                      {p.blank ? <p className="mt-2 text-muted">{say(L_LAW_UI.thePublisherPrintsThisArticle)}</p>
                        : <div className="mt-2 whitespace-pre-line leading-relaxed text-fg">{own ?? ru ?? en}</div>}
                      {/* (a Russian or EAEU act reads in Russian, its authentic text, in every language) */}
                      {!p.blank && !own && ru && <p className="mt-2 text-[12px] text-faint">{say(L_LAW_UI.russianAuthentic)}</p>}
                    </li>
                  );
                })}
                {!provs.length && <li className="text-muted">{arts.length ? say(L_LAW_UI.theCitedArticleIsnT) : say(citedWholeWords(text.provisions.length))}</li>}
              </ol>
            )}
          {inst.note && <p className="text-[12px] text-muted">{L(inst.note)}</p>}
          {/* (a text held as adopted, beside its wording in force: which of the two this is, and the link to the other) */}
          {text?.amendments?.length && INSTRUMENT[`${law}-current`] && (
            <p className="text-[12px] text-muted">{L(adoptedWordingWords(text.amendments.length))}{" "}
              {onOpen ? <button type="button" onClick={() => onOpen(`${law}-current`)} className="text-accent-text underline decoration-dotted underline-offset-2 hover:no-underline">{L(INSTRUMENT[`${law}-current`].short)}</button> : L(INSTRUMENT[`${law}-current`].short)}</p>
          )}
          <p className="text-[12px] text-faint">
            <a href={inst.source} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-accent-text hover:underline">{say(L_LAW_UI.source)} <ExternalLink className="size-3" /></a>
            {text?.source ? ` · ${say(L_LAW_UI.read)} ${fmtDate(text.source.read, lang)}${text.source.official ? "" : say(L_LAW_UI.unofficialCopy)}` : ""}
            {inst.homeOnly ? say(L_LAW_UI.answersOnlyFromRussia) : ""}
          </p>
        </div>
      )}
    </Modal>
  );
}
