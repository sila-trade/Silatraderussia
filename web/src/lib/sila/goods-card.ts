import { declStage, dutyOf, goodsLines, isClosed, originClaim } from "./engine";
import { govChecks, sheetDuty } from "./filing";
import { checksCountWords, claimWords, codesConfirmedWords, dutyGapWords, goodsWaitingWords, moreChecksWords, shortCodeWords, specificDutyWords } from "./goods-words";
import { antiDumpingSaid } from "./regulation/antidumping";
import { nationalSaid } from "./regulation/national";
import { isFileBroker } from "./policy";
import { dutyGap, isTariffCode } from "./tariff";
import type { Shipment, State } from "./types";
import { codesConfirmed, rowDoc, rowDocId } from "./rows";

// The goods and duty card on the importer's and the broker's file (goods.tsx GoodsCard), as one reader sees it: whether
// the invoice's lines are in, each line's notes, the duty-free claim, the customs system's figure against the estimate,
// and the codes. The screen lays it out and decides nothing; the walks read the same with the page that draws it (page.ts), so the same
// scenario reads the same, for every company (the owner, 5 November). What it carries to lay itself out is under `data`.

/** The goods and duty card, for one reader (`org`, in its workspace `ws`). `ready`: the ТН ВЭД is loaded. */
export function dutyCard(st: State, s: Shipment, org: string, ws?: string, ready = true) {
  const inv = s.checklist.find((i) => i.type === "INV" && rowDocId(i));
  // the goods as the declaration states them: the file's lines (of an invoice shipped in parts, the part it carries)
  const lines = inv && rowDoc(st, inv)?.lines?.length ? goodsLines(st, s) : [];
  if (!lines.length) return { waiting: goodsWaitingWords(st, s) };
  // the duty as the declaration sheet estimates it; under the tariff preference only once the document of origin backs it
  const est = sheetDuty(st, s), claim = est.each.some((x) => x.pref || x.fta) ? originClaim(st, s) : undefined;
  const unbacked = claim && claim.state !== "pass" && claim.state !== "warn" && claim.stake > 0 ? claim.stake : 0;
  const gap = dutyOf(s) && est.rated ? dutyGap(dutyOf(s)!.amount, est.rub + est.adRub) : undefined;
  return {
    waiting: undefined,
    data: { lines, est },
    rows: est.each.map((x, i) => ({
      short: !isTariffCode(lines[i].hs) ? shortCodeWords(lines[i].hs) : undefined,
      specific: x.specific ? specificDutyWords(x.note, x) : undefined,
      antiDumping: x.antiDumping ? antiDumpingSaid(x.antiDumping) : undefined,
      // Russia's own rate on the line (ПП РФ № 2240): applied, or owed without a certificate of origin
      national: x.national ? { words: nationalSaid(x.national), applied: x.national.covered } : undefined,
    })),
    claim: unbacked > 0 ? { fails: claim!.state === "fail", words: claim!.state === "fail" ? claimWords(unbacked, claim!.problems) : claimWords(unbacked) } : undefined,
    gap: dutyOf(s) && gap !== undefined ? dutyGapWords(gap) : undefined,
    // the codes: confirmed (by whom, when); the file's broker confirms them; or the importer waits for it to. Once the
    // declaration is approved (its codes signed off with it), filed, or the file closed, nothing is left to confirm
    codes: codesConfirmed(s) ? { confirmed: codesConfirmedWords(st, s) }
      : isClosed(s) || declStage(s) === "approved" ? undefined
      : ws === "broker" && isFileBroker(s, { org, person: "" }) ? { confirm: true, blocked: lines.some((l) => !isTariffCode(l.hs)) || (ready && est.unknown > 0) || est.each.some((x) => x.prohibited.length > 0) }
      : { byBroker: true },
  };
}

/** The file's checks card (checks.tsx Checks), for a reader in its workspace (`ws`): customs and the agencies don't see
 * Sila's comparison with the credit, the parties' and the banks' business. Only what needs attention is listed; the
 * rest opens on demand, its count in the line under the title. */
export function checksCard(s: Shipment, ws?: string) {
  const checks = ws === "customs" || ws === "agency" ? govChecks(s) : s.checks;
  const n = (k: string) => checks.filter((c) => c.state === k).length;
  const fails = n("fail"), warns = n("warn"), waiting = n("pending"), passed = n("pass");
  const RANK = { fail: 0, warn: 1, pending: 2, pass: 3 } as const, issues = fails + warns, rest = checks.length - issues;
  return {
    data: { checks: [...checks].sort((x, y) => RANK[x.state] - RANK[y.state]) }, fails, warns, waiting, issues, rest,
    count: checksCountWords({ fails, warns, passed, waiting }),
    more: rest > 0 ? moreChecksWords(rest, !!issues) : undefined,
  };
}
