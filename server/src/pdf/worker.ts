import path from "node:path";
import { fileURLToPath } from "node:url";
import { parentPort, Worker, workerData } from "node:worker_threads";
import { afterFilingOn, agenciesAct, agenciesOn, eblOn, helpOn, inSandbox, setEnv } from "@core/env";
import { currencies, hasRate, ratesAsOf, ratesByDay, setRates, setRatesByDay, toRub } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../core/env";
import { bankSetPdf } from "./bank-set";
import { filingPdf } from "./filing";
import { type Bytes, sheetPdf } from "./kit";
import { type Seal, sealFrom } from "./seal";

// The PDFs Sila makes from a file's documents (a filing package, a bank set) are drawn on a thread of their own (DR-09):
// a long one never holds up the requests the server is answering meanwhile. The thread asks for each document's bytes
// as it reaches it, and the server reads them from the database.

/** (and a workbook's print form, В-43: drawn from its cells, never kept) */
export type PdfJob = { kind: "filing"; st: State; file: string } | { kind: "set"; st: State; set: string } | { kind: "sheet"; sha: string };
type SealSettings = { SEAL_KEY?: string; SEAL_CERT?: string; SEAL_PASSPHRASE?: string; SEAL_NAME: string; TARIFF_FILE?: string };
type Made = { bytes: Uint8Array; pages: number };

/** what the drawing needs of the server's settings, as they are when it is asked; and the exchange rates the declaration
 * sheet converts with, as the server last read them (reference/fx.ts) */
const flags = () => ({ sandbox: inSandbox(), ebl: eblOn(), agenciesAct: agenciesAct(), agencies: agenciesOn(), afterFiling: afterFilingOn(), help: helpOn() });
const rates = () => ({ rub: Object.fromEntries(currencies().filter((c) => hasRate(c)).map((c) => [c, toRub(1, c)])), asOf: ratesAsOf(), days: ratesByDay() });

/** The thread: beside the source (run through tsx) or beside the bundle (dist/pdf-worker.js, scripts/build.mjs). */
function spawn(settings: SealSettings) {
  const here = fileURLToPath(import.meta.url);
  const dev = here.endsWith(".ts");
  return new Worker(dev ? here : path.join(path.dirname(here), "pdf-worker.js"), { workerData: { silaPdf: settings }, execArgv: dev ? ["--import", "tsx"] : [] });
}

/** PDFs drawn on their own thread, started on the first and kept; one that fails takes its jobs with it, the next starts anew. */
export function pdfThread(settings: SealSettings) {
  let w: Worker | undefined, n = 0;
  const jobs = new Map<number, { bytes: Bytes; ok: (m: Made) => void; no: (e: Error) => void }>();
  const thread = () => {
    if (w) return w;
    const t = spawn(settings);
    t.on("message", (m: { job: number; ask?: number; sha?: string; made?: Made; error?: string }) => {
      const j = jobs.get(m.job);
      if (!j) return;
      if (m.ask !== undefined) {
        j.bytes(m.sha!).then((b) => t.postMessage({ job: m.job, ask: m.ask, b }), (e: Error) => t.postMessage({ job: m.job, ask: m.ask, error: e.message }));
        return;
      }
      jobs.delete(m.job);
      if (m.made) j.ok(m.made);
      else j.no(new Error(m.error ?? "the PDF wasn't made"));
    });
    const gone = (e: Error) => { if (w === t) w = undefined; for (const j of jobs.values()) j.no(e); jobs.clear(); };
    t.on("error", gone);
    t.on("exit", (code) => gone(new Error(`the PDF thread stopped (${code})`)));
    t.unref();
    return (w = t);
  };
  return {
    make: (job: PdfJob, bytes: Bytes, publicUrl: string) => new Promise<Made>((ok, no) => {
      const id = ++n;
      jobs.set(id, { bytes, ok, no });
      thread().postMessage({ job: id, ...job, publicUrl, flags: flags(), rates: rates() });
    }),
    stop: async () => { const t = w; w = undefined; if (t) await t.terminate(); },
  };
}

/** On the thread: the server's environment once, then each job as it comes. */
async function serve(settings: SealSettings) {
  const port = parentPort!;
  installServerEnv();
  loadTariffFile(tariffPath(settings.TARIFF_FILE));
  const seal: Seal | null = sealFrom(settings);
  let asked = 0;
  const waiting = new Map<number, { ok: (b: { bytes: Buffer; mime: string } | null) => void; no: (e: Error) => void }>();
  port.on("message", async (m: { job: number; ask?: number; b?: { bytes: Uint8Array; mime: string } | null; error?: string } & Partial<PdfJob> & { publicUrl: string; flags: Record<string, boolean>; rates: ReturnType<typeof rates> }) => {
    if (m.ask !== undefined) {
      const x = waiting.get(m.ask);
      waiting.delete(m.ask);
      if (m.error) x?.no(new Error(m.error));
      else x?.ok(m.b ? { bytes: Buffer.from(m.b.bytes.buffer, m.b.bytes.byteOffset, m.b.bytes.byteLength), mime: m.b.mime } : null);
      return;
    }
    const bytes: Bytes = (sha) => new Promise((ok, no) => { const id = ++asked; waiting.set(id, { ok, no }); port.postMessage({ job: m.job, ask: id, sha }); });
    try {
      setEnv(m.flags);
      setRates(m.rates.rub, m.rates.asOf);
      setRatesByDay(m.rates.days);
      const st = (m as { st: State }).st;
      let made: Made;
      if (m.kind === "sheet") made = await sheetPdf(bytes, (m as { sha: string }).sha);
      else if (m.kind === "filing") {
        const s = st.shipments.find((x) => x.id === (m as { file: string }).file)!;
        made = await filingPdf(st, s, st.orgs[s.broker!], bytes, m.publicUrl, seal);
      } else made = await bankSetPdf(st, st.bankSets!.find((x) => x.id === (m as { set: string }).set)!, bytes, m.publicUrl, seal);
      port.postMessage({ job: m.job, made });
    } catch (e) { port.postMessage({ job: m.job, error: (e as Error).message }); }
  });
}

if (workerData?.silaPdf) void serve(workerData.silaPdf as SealSettings);
