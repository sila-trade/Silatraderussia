"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, CircleAlert, CircleCheck, CircleDashed, CircleX, Download, FileSearch, History, LoaderCircle, Search, ShieldCheck, Upload } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { btn, cx, field } from "@/components/ui";
import { fmtDate, short } from "@/lib/format";
import type { Bi, Tri } from "@/lib/i18n";
import { api } from "@/lib/live/api";
import { downloadBundle, proveFile, type Proven } from "@/lib/live/ledger";
import { monthName } from "@/lib/sila/brief";
import { DOC, POSTS } from "@/lib/sila/catalog";
import type { DocType } from "@/lib/sila/types";
import { eblHandedWords, onChainWords, proofBroken, proofCheckWords, proofLineWords, replacedByWords, setMadeByWords, setReplacedWords, versionWords } from "@/lib/sila/verify-words";
import { TermHelp } from "@/components/sila/explain";
import { withVersion } from "@/lib/sila/doc-words";

// Sila Verify in the real product: the server's public look-up, and the ledger proof checked here in the browser, with
// the chain asked directly. By the file, everything; by the number, only that it came through Sila and from whom.

type Found = {
  type: DocType; name?: Bi; number: string; version: number; at: string;
  sender: { name: Bi; verified: boolean }; signer?: Bi; fingerprint?: string;
  newer?: { version: number; at: string }; ebl?: { state: string; holder: Bi | null };
  chain?: { deliveries: number; tx: string; at: string; title?: { moves: number; tx: string; at: string } };
};
type Resp = {
  by: "file" | "number" | "set" | "package" | "brief"; docs?: Found[];
  set?: { id: string; at: string; maker: { name: Bi; verified: boolean }; pdf?: { sha256: string; pages: number }; docs: Found[] };
  /** a PDF Sila made: a broker's filing package, or a post's integrity brief */
  package?: { report: string; pages: number; at: string };
  brief?: { id: string; post: string; month: string; pages: number; at: string };
};

/** The public site's own words: Russian too, where the site is in Russian. */
function useSite() {
  const { site } = useT();
  const tx = (en: string, ar: string, ru?: string) => (site === "ar" ? ar : site === "ru" ? ru ?? en : en);
  return { tx, say: (w: Tri) => tx(w.en, w.ar, w.ru) };
}

async function sha256(file: File) {
  const buf = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function LiveVerifyBox({ initial = "" }: { initial?: string }) {
  const { L, lang } = useT();
  const { tx, say } = useSite();
  const [q, setQ] = useState(initial);
  const [phase, setPhase] = useState<"idle" | "checking" | "done">(initial ? "checking" : "idle");
  const [asked, setAsked] = useState(initial);
  const [res, setRes] = useState<Resp | null>(null);
  const [proof, setProof] = useState<Proven | null>(null);
  const [failed, setFailed] = useState(false);

  const run = async (v: string) => {
    const k = v.trim();
    setAsked(k); setPhase("checking"); setProof(null); setFailed(false); setRes(null);
    try {
      const r = await api<Resp>("GET", `/api/verify?q=${encodeURIComponent(k)}`);
      setRes(r);
      if (r.by === "file" && r.docs?.length) setProof(await proveFile(k.toLowerCase()).catch(() => null));
    } catch { setFailed(true); }
    setPhase("done");
  };
  useEffect(() => {
    if (!initial) return;
    const t = setTimeout(() => void run(initial), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hit = res?.docs?.[0];
  const byFile = res?.by === "file";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
        <form onSubmit={(e) => { e.preventDefault(); void run(q); }} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} dir="auto" aria-label={tx("Document number", "رقم المستند", "Номер документа")} className={cx(field, "ps-10")} placeholder={tx("Document number", "رقم المستند", "Номер документа")} />
          </div>
          <button className={btn.primary} disabled={!q.trim()}><FileSearch className="size-4" />{tx("Verify", "تحققوا", "Проверить")}</button>
        </form>
        <label className="mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-white/50 px-6 py-8 text-center hover:border-sea-400">
          <Upload className="size-6 text-sea-500" strokeWidth={1.5} />
          <span className="text-[13px] font-semibold">{tx("Or choose the PDF you received", "أو اختاروا ملف PDF الذي استلمتموه", "Или выберите полученный PDF-файл")}</span>
          <span className="text-[12px] text-muted">{tx("Your browser checks it is exactly the file that was signed. It stays on your device.", "يتحقق متصفحكم من أنه الملف نفسه الذي وُقّع، ويبقى على جهازكم.", "Ваш браузер проверит, что это в точности подписанный файл. Файл остаётся на вашем устройстве.")}</span>
          <input type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const h = await sha256(f); setQ(h); void run(h); } }} />
        </label>
        <p className="mt-4 text-[12px] text-faint">{tx("Use the number printed on the document, a bill of lading number, or the reference on a document set for a bank.", "استخدموا الرقم المطبوع على المستند، أو رقم سند الشحن، أو مرجع مجموعة المستندات المقدّمة إلى البنك.", "Используйте номер, напечатанный на документе, номер коносамента или номер комплекта документов для банка.")}</p>
      </div>

      <div className={cx("rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6", phase === "idle" && "max-lg:hidden")}>
        {phase === "idle" && (
          <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center text-muted">
            <ShieldCheck className="size-10 text-sea-400" strokeWidth={1.3} />
            <p className="max-w-xs text-[13px]">{tx("You will see who sent the document, who signed it, when, and whether your copy has changed.", "سترون من أرسل المستند ومن وقّعه ومتى، وما إذا كانت نسختكم قد تغيّرت.", "Вы увидите, кто отправил документ, кто и когда его подписал и изменялась ли ваша копия.")}</p>
          </div>
        )}
        {phase === "checking" && (
          <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center">
            <LoaderCircle className="size-8 animate-spin text-sea-500" />
            <p className="text-[13px] font-medium">{tx("Checking…", "جارٍ التحقق…", "Проверяем…")}</p>
            <p className="ltr max-w-[300px] truncate font-mono text-[12px] text-faint">{asked}</p>
          </div>
        )}
        {phase === "done" && failed && (
          <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center">
            <CircleAlert className="size-10 text-warn" strokeWidth={1.4} />
            <p className="max-w-xs text-[12.5px] text-muted">{tx("Sila can't be reached right now. Try again in a moment.", "تعذّر الوصول إلى صلة الآن. حاولوا بعد قليل.", "Sila сейчас недоступна. Повторите попытку через минуту.")}</p>
          </div>
        )}
        {phase === "done" && res?.set && <LiveSet set={res.set} asked={asked} />}
        {phase === "done" && (res?.package || res?.brief) && <LiveMade res={res} />}
        {phase === "done" && res && !res.set && !res.package && !res.brief && !hit && (
          <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center">
            <CircleAlert className="size-10 text-warn" strokeWidth={1.4} />
            <div className="text-[15px] font-semibold">{tx("Not found on Sila", "غير موجود في صلة", "В Sila не найдено")}</div>
            <p className="max-w-xs text-[12.5px] text-muted">{tx("Nothing on Sila matches. Either the document never went through Sila, or this file has been changed since it was signed.", "لا يطابق شيء في صلة. فإما أن المستند لم يمر عبر صلة، أو أن هذا الملف تغيّر بعد توقيعه.", "В Sila нет совпадений. Либо документ никогда не проходил через Sila, либо этот файл был изменён после подписания.")}</p>
          </div>
        )}
        {phase === "done" && hit && (
          <div className="rise">
            <div className={cx("flex items-center gap-2 text-[13px] font-semibold", hit.newer ? "text-warn" : "text-ok")}>
              {hit.newer ? <History className="size-5" /> : <ShieldCheck className="size-5" />}
              {hit.newer ? tx("Found, but a newer version exists", "موجود، لكن توجد نسخة أحدث", "Найден, но есть более новая версия") : byFile ? tx("Genuine and unchanged", "أصلي ولم يتغير", "Подлинный и не изменён") : tx("Found on Sila", "موجود في صلة", "Найден в Sila")}
            </div>
            <div className="title mt-3 text-[20px] text-fg">{L(hit.name ?? DOC[hit.type]?.name ?? { en: hit.type, ar: hit.type })}</div>
            <div className="mt-1 text-[12px] text-muted"><span className="ltr font-mono">{hit.number}</span>{hit.version > 1 ? ` · ${say(versionWords(hit.version))}` : ""}</div>
            <dl className="mt-5 divide-y divide-line rounded-xl border border-line bg-white text-[12.5px]">
              <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{tx("Sent by", "أرسله", "Отправитель")}</dt><dd className="inline-flex items-center gap-1.5 font-medium">{L(hit.sender.name)}{hit.sender.verified ? <BadgeCheck className="size-3.5 text-sea-500" /> : <CircleAlert className="size-3.5 text-warn" />}</dd></div>
              <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{tx("Company checked by Sila", "تحققت صلة من الشركة", "Компания проверена Sila")}</dt><dd>{hit.sender.verified ? tx("Yes", "نعم", "Да") : tx("Not yet", "ليس بعد", "Пока нет")}</dd></div>
              {hit.signer && <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{tx("Signed by", "الموقّع", "Подписал")}</dt><dd>{L(hit.signer)}</dd></div>}
              <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{tx("When", "التاريخ", "Когда")}</dt><dd>{fmtDate(hit.at, lang, true)}</dd></div>
              {hit.ebl && <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{tx("Bill of lading held by", "حامل سند الشحن", "Держатель коносамента")}</dt><dd className="text-end">{hit.ebl.state === "active" ? L(hit.ebl.holder ?? { en: "—", ar: "—", ru: "—" }) : hit.ebl.state === "surrendered" ? say(eblHandedWords(hit.ebl.holder)) : hit.ebl.state === "transferring" || hit.ebl.state === "elsewhere" ? tx("On another eBL platform", "على منصة سندات شحن إلكترونية أخرى", "На другой платформе электронных коносаментов") : tx("Switched to paper", "حُوّلت إلى ورقية", "Переведён на бумажный носитель")}</dd></div>}
              {hit.chain && <OnChainRow c={hit.chain} explorer={proof?.explorer ?? null} />}
              {hit.newer && <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{tx("Newest version", "أحدث نسخة", "Новейшая версия")}</dt><dd>{say(versionWords(hit.newer.version))} · {fmtDate(hit.newer.at, lang)}</dd></div>}
            </dl>
            {hit.fingerprint && (
              <div className="mt-5">
                <p className="text-start text-[12px] text-muted"><span className="flex items-center gap-1 font-medium text-fg">{tx("Digital fingerprint", "البصمة الرقمية", "Цифровой отпечаток")}<TermHelp term="fingerprint" /></span><span className="ltr mt-0.5 block break-all font-mono text-[10.5px]">{hit.fingerprint}</span></p>
              </div>
            )}
            {byFile && proof && <LedgerProof proof={proof} name={`sila-proof-${hit.number || "document"}.json`} />}
            <p className="mt-4 text-[12px] text-faint">{byFile ? tx("Your file is exactly the one this company signed. This confirms who sent it, not that everything it says is correct.", "ملفكم هو نفسه الذي وقّعته هذه الشركة. ويؤكد هذا من أرسله، لا صحة كل ما فيه.", "Ваш файл в точности совпадает с тем, что подписала эта компания. Это подтверждает отправителя, но не достоверность всего содержания.") : tx("A document with this number was sent through Sila by this company. To check your copy hasn't been changed, choose the PDF.", "أُرسل مستند بهذا الرقم عبر صلة من هذه الشركة. وللتأكد من أن نسختكم لم تتغير اختاروا ملف PDF.", "Документ с этим номером отправлен через Sila этой компанией. Чтобы убедиться, что ваша копия не изменена, выберите PDF-файл.")}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/** Where the document is on the public chain: the companies it was delivered to there, an eBL's title moves, the transaction. */
function OnChainRow({ c, explorer }: { c: NonNullable<Found["chain"]>; explorer: string | null }) {
  const { tx, say } = useSite();
  const where = onChainWords(c.deliveries, c.title?.moves ?? 0);
  const h = c.title?.tx ?? c.tx;
  return (
    <div className="flex justify-between gap-3 px-4 py-2.5">
      <dt className="inline-flex items-center gap-1 text-muted">{tx("On the public chain", "على السلسلة العامة", "В публичном блокчейне")}<TermHelp term="onChain" /></dt>
      <dd className="text-end">{where ? `${say(where)} · ` : ""}{explorer
        ? <a href={`${explorer.replace(/\/$/, "")}/tx/${h}`} target="_blank" rel="noreferrer noopener" className="ltr font-mono text-[11.5px] text-accent-text hover:underline">{short(h)}</a>
        : <span className="ltr font-mono text-[11.5px]">{short(h)}</span>}</dd>
    </div>
  );
}

/** The ledger proof in one line; how it is proven, and the proof itself, on demand. */
function LedgerProof({ proof, name }: { proof: Proven; name: string }) {
  const { tx, say: sayT } = useSite();
  const b = proof.bundle;
  const broken = proofBroken(proof);
  const line = sayT(proofLineWords(proof));
  const label: Record<string, string> = { file: tx("The file", "الملف", "Файл"), event: tx("Its event", "الحدث", "Его событие"), batch: tx("The batch", "الدفعة", "Пакет"), anchor: tx("The anchor", "التثبيت", "Закрепление") };
  // each check in the reader's language; a failure the chain explains keeps its own words
  const say = (key: string, ok: boolean | null, detail: string) => { const w = proofCheckWords(proof, key, ok); return w ? sayT(w) : detail; };
  const rows = b ? [...proof.checks.filter((c) => c.key !== "anchor"), { key: "anchor", ok: proof.chain?.ok ?? null, detail: proof.chain?.detail ?? proof.checks.find((c) => c.key === "anchor")?.detail ?? "" }] : [];
  return (
    <details className="mt-5 rounded-xl border border-line bg-surface-solid/60 text-[12.5px]">
      <summary className={cx("cursor-pointer list-none px-4 py-3 font-medium", broken ? "text-bad" : "text-fg")}>{line}</summary>
      {b && (
        <div className="border-t border-line px-4 py-3">
          <ul className="space-y-2">
            {rows.map((c) => (
              <li key={c.key} className="flex items-start gap-2">
                {c.ok === true ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" /> : c.ok === false ? <CircleX className="mt-0.5 size-4 shrink-0 text-bad" /> : <CircleDashed className="mt-0.5 size-4 shrink-0 text-faint" />}
                <span><span className="font-medium">{label[c.key]}</span> · <span className="text-muted">{say(c.key, c.ok, c.detail)}</span></span>
              </li>
            ))}
          </ul>
          {b.batch.anchor && <p className="mt-2 text-[12px] text-muted">{tx("Transaction", "المعاملة", "Транзакция")} <span className="ltr break-all font-mono text-[11px]">{proof.explorer ? <a className="text-accent-text hover:underline" href={`${proof.explorer.replace(/\/$/, "")}/tx/${b.batch.anchor.tx}`} target="_blank" rel="noreferrer">{short(b.batch.anchor.tx)}</a> : short(b.batch.anchor.tx)}</span></p>}
          <button type="button" onClick={() => downloadBundle(b, name)} className={cx(btn.secondary, "mt-3 px-3 py-1.5")}><Download className="size-4" />{tx("Download the proof", "نزّلوا الإثبات", "Скачать доказательство")}</button>
        </div>
      )}
    </details>
  );
}

/** A PDF Sila made itself (a filing package, a post's brief): which it is, and when Sila made it. */
function LiveMade({ res }: { res: Resp }) {
  const { L, lang } = useT();
  const { tx } = useSite();
  const p = res.package, br = res.brief;
  const made = p ?? br!;
  return (
    <div className="rise">
      <div className="flex items-center gap-2 text-[13px] font-semibold text-ok"><ShieldCheck className="size-5" />{tx("Genuine and unchanged", "أصلي ولم يتغير", "Подлинный и не изменён")}</div>
      <div className="title mt-3 text-[20px] text-fg">{p ? tx("Filing package", "ملف التقديم", "Пакет для подачи") : tx("Integrity brief", "تقرير النزاهة", "Сводка о добросовестности")}</div>
      <div className="mt-1 text-[12px] text-muted">
        <span className="ltr font-mono">{p ? p.report : br!.id}</span>
        {br && <> · {L(POSTS[br.post]?.name ?? { en: br.post, ar: br.post })} · {monthName(br.month, lang)}</>}
      </div>
      <dl className="mt-5 divide-y divide-line rounded-xl border border-line bg-white text-[12.5px]">
        <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{tx("Made by", "أعدّتها", "Создан")}</dt><dd className="font-medium">{tx("Sila", "صلة", "Sila")}</dd></div>
        <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{tx("When", "التاريخ", "Когда")}</dt><dd>{fmtDate(made.at, lang, true)}</dd></div>
        <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{tx("Pages", "الصفحات", "Страниц")}</dt><dd>{made.pages}</dd></div>
      </dl>
      <p className="mt-4 text-[12px] text-faint">{p
        ? tx("Your file is exactly the PDF Sila made for this check report, from the documents on the file.", "ملفكم هو نفسه ملف PDF الذي أعدّته صلة لتقرير الفحص هذا من مستندات الملف.", "Ваш файл в точности совпадает с PDF, который Sila сформировала для этого отчёта о проверке из документов файла.")
        : tx("Your file is exactly the brief Sila made for this post and month.", "ملفكم هو نفسه التقرير الذي أعدّته صلة لهذا المركز وهذا الشهر.", "Ваш файл в точности совпадает со сводкой, которую Sila сформировала для этого поста за этот месяц.")}</p>
    </div>
  );
}

function LiveSet({ set, asked }: { set: NonNullable<Resp["set"]>; asked: string }) {
  const { L, lang } = useT();
  const { tx, say } = useSite();
  const replaced = set.docs.filter((d) => d.newer).length;
  return (
    <div className="rise">
      <div className={cx("flex items-center gap-2 text-[13px] font-semibold", replaced ? "text-warn" : "text-ok")}>
        {replaced ? <History className="size-5" /> : <ShieldCheck className="size-5" />}
        {replaced ? say(setReplacedWords(replaced))
          : set.pdf?.sha256 === asked.toLowerCase() ? tx("Genuine and unchanged: the PDF Sila made of this set", "أصلي ولم يتغير: ملف PDF الذي أعدّته صلة لهذه المجموعة", "Подлинный и не изменён: PDF этого комплекта, сформированный Sila") : tx("Found on Sila", "موجودة في صلة", "Найдено в Sila")}
      </div>
      <div className="title mt-3 text-[20px] text-fg">{tx("Document set for a bank", "مجموعة مستندات لبنك", "Комплект документов для банка")}</div>
      <div className="mt-1 text-[12px] text-muted"><span className="ltr font-mono">{set.id}</span> · {say(setMadeByWords(L(set.maker.name)))} · {fmtDate(set.at, lang, true)}</div>
      <ul className="mt-5 divide-y divide-line rounded-xl border border-line bg-white text-[12.5px]">
        {set.docs.map((d) => (
          <li key={`${d.type}-${d.number}-${d.version}`} className="px-4 py-2.5">
            <div className="flex items-baseline justify-between gap-3"><span className="font-medium">{L(withVersion(d.name ?? DOC[d.type]?.name ?? { en: d.type, ar: d.type }, d.version))}</span>{d.fingerprint && <span className="ltr shrink-0 font-mono text-[11.5px] text-muted">{short(d.fingerprint)}</span>}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-muted">
              <span className="ltr font-mono">{d.number}</span> · <span className="inline-flex items-center gap-1">{L(d.sender.name)}{d.sender.verified && <BadgeCheck className="size-3.5 text-sea-500" />}</span> · {fmtDate(d.at, lang)}
              {d.newer && <span className="text-warn"> · {say(replacedByWords(d.newer))}</span>}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[12px] text-faint">{tx("Each document was signed in Sila by the company that sent it. Compare the fingerprints with the pages you hold, or choose a document's PDF to check it is unchanged.", "كل مستند وقّعته في صلة الشركة التي أرسلته. قارنوا البصمات بالصفحات التي لديكم، أو اختاروا ملف PDF لمستند للتأكد من أنه لم يتغير.", "Каждый документ подписан в Sila компанией, которая его отправила. Сравните цифровые отпечатки с имеющимися у вас страницами или выберите PDF-файл документа, чтобы проверить, что он не изменён.")}</p>
    </div>
  );
}
