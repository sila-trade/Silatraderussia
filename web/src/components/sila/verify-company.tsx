"use client";
import { useRef, useState } from "react";
import { CircleAlert, FileUp, ScanText, ShieldCheck, Sparkles } from "lucide-react";
import { homeDay } from "@/lib/format";
import { LIVE } from "@/lib/mode";
import { uploadChosen } from "@/lib/live/state";
import { readForForm, type ReadForForm } from "@/lib/live/reader";
import { extractFields } from "@/lib/sila/kyb";
import { T_AUTOFILL_UI } from "@/lib/sila/trade-ui";
import { COUNTRY } from "@/lib/sila/catalog";
import type { Me } from "@/lib/sila/me";
import { giveKyb } from "@/lib/sila/store";
import { verifyCard, type VerifyCard } from "@/lib/sila/party-cards";
import { useT } from "../i18n-provider";
import { SignDrawer } from "../sign-drawer";
import { btn, Card, CardHeader, cx, field, label, Modal } from "../ui";
import { useNow, useSay, useTx } from "./bits";
import { KybChecks } from "./kyb";
import { extractFromWords, registryOfWords } from "@/lib/sila/screening-words";
import { autofillWords, pagesWords } from "@/lib/sila/upload-words";
import { VERIFY_UI } from "@/lib/sila/kyb-ui";
import { UI } from "@/lib/sila/ui-words";

type File = { name: string; size?: number; sha256?: string; mime?: string };


/**
 * A foreign supplier verifies its company once, when a file requires it, from its link or its workspace: its registry extract and who signs for
 * it; the account its invoices are paid to, with its bank's letter, if it chooses (the owner, 10 November). Sila's fixed rules check it at once (actions.ts
 * kybByRules), each check saying where it was made, or what would settle it; Sila's reviewer decides the application.
 * Its buyers see its documents as from a verified company once the reviewer verifies it.
 */
export function VerifyCompany({ me, className, onLink, footer, card }: { me: Me; className?: string; onLink?: boolean; footer?: React.ReactNode; card?: unknown }) {
  const { L } = useT();
  const tx = useTx(), say = useSay();
  const now = useNow();
  // a link's party is a company, addressed as one; in its workspace, the person
  const ta = (en: string, plural: string, one: string, ru?: string) => tx(en, onLink ? plural : one, ru);
  const o = me.org;
  const k = o.kyb;
  const [open, setOpen] = useState(false);
  const [sign, setSign] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [letter, setLetter] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  // the extract read as it uploads, and laid over the form only when the company presses Autofill (as its papers are)
  const [reading, setReading] = useState<Promise<ReadForForm> | null>(null);
  const [fill, setFill] = useState<"idle" | "reading" | "unread" | number>("idle");
  const [f, setF] = useState({ registryNo: "", authority: "", issued: "", signatory: "", title: "", iban: "", bank: "" });
  const input = useRef<HTMLInputElement>(null);
  const letterInput = useRef<HTMLInputElement>(null);
  // asked where a file requires it; otherwise offered, for the supplier to give of its own accord (engine.ts verifyAsk;
  // the card as the page model has it: party-cards.ts verifyCard)
  const c = (card as VerifyCard | undefined) ?? verifyCard(me.st, me.actor, !!onLink);
  if (!c || !k) return null;
  const set = (x: Partial<typeof f>) => setF((v) => ({ ...v, ...x }));
  const given = k.given;
  const needsFile = !file && !given?.extract;
  // the account is optional (the owner, 10 November)
  const ready = !needsFile && f.registryNo.trim() && f.authority.trim() && f.signatory.trim();
  const country = L(COUNTRY[o.country] ?? { en: o.country, ar: o.country });
  const start = () => {
    setF({ registryNo: given?.registryNo ?? "", authority: given?.authority ?? "", issued: given?.issued?.slice(0, 10) ?? "", signatory: given?.signatory ?? "", title: given?.title ?? "", iban: given?.iban ?? "", bank: given?.bank ?? "" });
    setFile(null); setLetter(null); setReading(null); setFill("idle"); setOpen(true);
  };
  const autofill = async () => {
    setFill("reading");
    const r = await reading!;
    const got = r.mode === "prefill" && !r.unreadable ? extractFields(r.entered) : {};
    if (!Object.keys(got).length) { setFill("unread"); return; }
    set(got); setFill(Object.keys(got).length);
  };
  // given again since the reviewer rejected it: under review again; refused, the reasons (party-cards.ts verifyCard)
  const { refused, again } = c.data;
  // offered, never asked: one quiet line under the party's own work, not a card with a call to act (the owner: an EAEU
  // producer, or any supplier nothing requires it of, is asked for its documents, not its company's details)
  const offer = c.data.offer;
  return (
    <>
      {offer ? (
        <p className={cx(className, "rounded-lg bg-ice-50 px-4 py-3 text-[12.5px]")}>
          <span className="text-muted">{L(c.line!)}</span>{" "}
          <button onClick={start} className="font-medium text-accent-text">{say(c.act!)}</button>
        </p>
      ) : <Card className={cx(className, refused && "border-bad/40")}>
        <CardHeader title={say(c.title!)} sub={say(c.sub!)}
          action={c.act && <button onClick={start} className={cx(btn.primary, "shrink-0 px-3 py-1.5 text-[12.5px]")}><ShieldCheck className="size-4" />{say(c.act)}</button>} />
        {refused && (
          <ul className="space-y-1.5 px-5 py-3 text-[12.5px] text-bad">
            {(c.reasons ?? []).map((r, i) => <li key={i} className="flex items-start gap-2"><CircleAlert className="mt-0.5 size-4 shrink-0" />{L(r)}</li>)}
          </ul>
        )}
        {given && (!refused || again) && <div className="py-1.5"><KybChecks o={o} /></div>}
        {footer && <div className="border-t border-line px-5 py-4">{footer}</div>}
      </Card>}
      <Modal open={open && !sign} onClose={() => setOpen(false)} wide title={ta("Verify your company", "وثّقوا شركتكم", "وثّق شركتكم", "Пройдите проверку компании")}
        footer={<><button onClick={() => setOpen(false)} className={btn.ghost}>{say(UI.cancel)}</button><button disabled={!ready} onClick={() => setSign(true)} className={btn.primary}>{ta("Review and sign", "راجعوا ووقّعوا", "راجعوا ووقّعوا", "Проверить и подписать")}</button></>}>
        <div className="space-y-5 text-[13px]">
          <fieldset>
            <legend className="mb-2 font-medium">{say(VERIFY_UI.yourRegistryExtract)}</legend>
            <p className="mb-2 text-[12px] text-muted">{say(extractFromWords(country))}</p>
            {file || given?.extract ? (
              <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-4 py-2.5"><span className="font-medium">{file?.name ?? ta("The extract you gave", "المستخرج الذي قدّمتموه", "المستخرج الذي قدّمته", "Предоставленная выписка")}</span><button onClick={() => input.current?.click()} className="text-[12.5px] font-medium text-accent-text">{say(VERIFY_UI.anotherFile)}</button></div>
            ) : (
              <div className="mb-3 flex flex-wrap gap-2">
                <button onClick={() => input.current?.click()} className={btn.secondary}><FileUp className="size-4" />{ta("Choose the file", "اختاروا الملف", "اختاروا الملف", "Выбрать файл")}</button>
                {!LIVE && <button onClick={() => { setFile({ name: "Registry extract.pdf" }); set({ registryNo: f.registryNo || "1010" + o.id.length + "48821", authority: f.authority || say(registryOfWords(country)), issued: homeDay(Date.now()) }); }} className={btn.secondary}><Sparkles className="size-4" />{ta("Use an example document", "استخدموا مستنداً مثالاً", "استخدموا مستنداً مثالاً", "Использовать пример документа")}</button>}
              </div>
            )}
            {failed && <p role="alert" className="mb-2 text-[12.5px] text-bad">{ta("That couldn't be uploaded. Use one PDF, or photos of its pages, under 25 MB.", "تعذّر الرفع. استخدموا ملف PDF واحداً أو صور صفحاته، بحجم أقل من 25 ميغابايت.", "تعذّر الرفع. استخدم ملف PDF واحداً أو صور صفحاته، بحجم أقل من 25 ميغابايت.", "Не удалось загрузить. Используйте один PDF или фотографии страниц, до 25 МБ.")}</p>}
            <input ref={input} type="file" multiple className="hidden" accept=".pdf,image/*" onChange={async (e) => {
              const xs = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (!xs.length) return;
              if (!LIVE) { setFile({ name: xs.length > 1 ? say(pagesWords(xs.length)) : xs[0].name }); return; }
              setFailed(false);
              try { const up = (await uploadChosen(xs)).up; setFile(up); setReading(readForForm(up.sha256, "EXTRACT")); setFill("idle"); } catch { setFailed(true); }
            }} />
            {LIVE && reading && (fill === "idle" || fill === "reading") && <button disabled={fill === "reading"} onClick={autofill} className={cx(btn.secondary, "mb-3")}><ScanText className="size-4" />{fill === "reading" ? say(T_AUTOFILL_UI.readingTheDocument) : say(T_AUTOFILL_UI.autofillFromTheDocument)}</button>}
            {typeof fill === "number" && <p role="status" className="mb-3 text-[12.5px] text-muted">{say(autofillWords(fill, 0))}</p>}
            {fill === "unread" && <p role="status" className="mb-3 text-[12.5px] text-muted">{say(T_AUTOFILL_UI.silaFoundNothingToFill)}</p>}
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label htmlFor="vc-no" className={label}>{say(VERIFY_UI.registrationNumber)}</label><input id="vc-no" value={f.registryNo} onChange={(e) => set({ registryNo: e.target.value })} className={cx(field, "ltr")} /></div>
              <div><label htmlFor="vc-auth" className={label}>{say(VERIFY_UI.registryThatKeepsIt)}</label><input id="vc-auth" value={f.authority} onChange={(e) => set({ authority: e.target.value })} className={field} /></div>
              <div><label htmlFor="vc-issued" className={label}>{say(VERIFY_UI.issuedOn)}</label><input id="vc-issued" type="date" value={f.issued} onChange={(e) => set({ issued: e.target.value })} className={field} /></div>
            </div>
            {/* older than six months, as Sila's review counts it (183 days): said here, where a recent one can still be given */}
            {f.issued && now - Date.parse(f.issued) > 183 * 86_400_000 && <p role="status" className="mt-2 text-[12.5px] text-warn">{ta("This extract was issued more than six months ago: give a recent one.", "صدر هذا المستخرج قبل أكثر من ستة أشهر: قدّموا مستخرجاً حديثاً.", "صدر هذا المستخرج قبل أكثر من ستة أشهر: قدّم مستخرجاً حديثاً.", "Выписка выдана более шести месяцев назад: предоставьте свежую.")}</p>}
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-medium">{say(VERIFY_UI.whoSignsForTheCompany)}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label htmlFor="vc-sig" className={label}>{say(VERIFY_UI.nameAsOnTheExtract)}</label><input id="vc-sig" value={f.signatory} onChange={(e) => set({ signatory: e.target.value })} className={field} /></div>
              <div><label htmlFor="vc-title" className={label}>{say(VERIFY_UI.title)}</label><input id="vc-title" value={f.title} onChange={(e) => set({ title: e.target.value })} className={field} /></div>
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-medium">{ta("The account your invoices are paid to (optional)", "الحساب الذي تُدفع إليه فواتيركم (اختياري)", "الحساب الذي تُدفع إليه فواتيركم (اختياري)", "Счет для оплаты ваших инвойсов (необязательно)")}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label htmlFor="vc-iban" className={label}>{say(VERIFY_UI.ibanOrAccountNumber)}</label><input id="vc-iban" value={f.iban} onChange={(e) => set({ iban: e.target.value })} className={cx(field, "ltr")} /></div>
              <div><label htmlFor="vc-bank" className={label}>{say(VERIFY_UI.bankAndSwiftCode)}</label><input id="vc-bank" value={f.bank} onChange={(e) => set({ bank: e.target.value })} className={field} /></div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-4 py-2.5">
              <span><span className="font-medium">{letter?.name ?? (given?.letter ? ta("The bank's letter you gave", "خطاب البنك الذي قدّمتموه", "خطاب البنك الذي قدّمته", "Предоставленное письмо банка") : say(VERIFY_UI.letterFromYourBank))}</span>
                {!letter && !given?.letter && <span className="block text-[12px] text-muted">{say(VERIFY_UI.confirmingTheAccountIsIn)}</span>}</span>
              <button onClick={() => letterInput.current?.click()} className="shrink-0 text-[12.5px] font-medium text-accent-text">{letter || given?.letter ? say(VERIFY_UI.anotherFile) : ta("Choose the file", "اختاروا الملف", "اختاروا الملف", "Выбрать файл")}</button>
            </div>
            <input ref={letterInput} type="file" multiple className="hidden" accept=".pdf,image/*" onChange={async (e) => {
              const xs = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (!xs.length) return;
              if (!LIVE) { setLetter({ name: xs.length > 1 ? say(pagesWords(xs.length)) : xs[0].name }); return; }
              setFailed(false);
              try { setLetter((await uploadChosen(xs)).up); } catch { setFailed(true); }
            }} />
          </fieldset>
        </div>
      </Modal>
      <SignDrawer open={sign} onClose={() => setSign(false)} act={{ name: "giveKyb" }} title={ta("Verify your company", "وثّقوا شركتكم", "وثّق شركتكم", "Пройдите проверку компании")}
        fields={[
          { label: say(UI.company), value: L(o.name) },
          { label: say(VERIFY_UI.registry), value: `${f.authority} · ${f.registryNo}` },
          { label: say(VERIFY_UI.signsForIt), value: f.title ? `${f.signatory}, ${f.title}` : f.signatory },
          ...(f.iban.trim() ? [{ label: say(VERIFY_UI.account), value: f.bank ? `${f.iban} · ${f.bank}` : f.iban }] : []),
        ]}
        onSigned={async () => {
          const asDoc = (x: File | null) => (x ? { name: x.name, size: x.size ?? 48_000, ...(x.sha256 ? { sha256: x.sha256, mime: x.mime } : {}) } : undefined);
          await giveKyb(me.actor, { registryNo: f.registryNo.trim(), authority: f.authority.trim(), issued: f.issued ? new Date(f.issued).toISOString() : undefined, signatory: f.signatory.trim(), title: f.title.trim() || undefined, iban: f.iban.trim() || undefined, bank: (f.iban.trim() && f.bank.trim()) || undefined }, asDoc(file), f.iban.trim() ? asDoc(letter) : undefined);
          setSign(false); setOpen(false);
        }} />
    </>
  );
}
