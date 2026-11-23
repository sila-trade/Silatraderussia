import { CHECK } from "./engine";
import type { Bi } from "../i18n";
import { type Msg, msg, renderBi } from "./msg";
import type { Flag } from "./open";
import { noStop, ruOf } from "../i18n";

// What the file's checks leave open (open.ts flagsOnFile), in words: a short title for a list or the morning e-mail,
// and the sentence under its settler's step with what to do. One wording per kind of finding, for every reader.

/** A finding's name in a list or an e-mail. */
export function flagTitle(f: Flag): Bi {
  if (f.kind === "price") return renderBi(msg("flags.price"));
  if (f.kind === "reference") return renderBi(msg("flags.reference"));
  if (f.kind === "difference") return renderBi(msg(f.check.key === CHECK.origin ? "flags.origin" : "flags.codes"));
  return f.check.detail;
}

/** The sentence under its settler's step: what stands and what to do (the prices have a step of their own, plan.ts),
 * said in the reader's language with the file's names (msg.ts inLang, with the file as its context). */
export function flagLine(f: Flag): Msg | undefined {
  const detail = { en: noStop(f.check.detail.en), ar: noStop(f.check.detail.ar), ru: noStop(ruOf(f.check.detail)) };
  if (f.kind === "difference") return f.check.key === CHECK.origin
    ? msg("lead.originOpened", { detail: { text: f.check.detail }, inv: { docType: "INV" } })
    : msg("lead.codesDiffer", { detail: { text: detail } });
  if (f.kind === "reference") return msg("lead.referenceFails", { detail: { text: detail } });
  return undefined;
}
