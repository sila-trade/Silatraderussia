"use client";
import { useRef, useState } from "react";
import { FileUp, Sparkles } from "lucide-react";
import { useT } from "../i18n-provider";
import { SignDrawer } from "../sign-drawer";
import { btn, field, label as labelCls, Modal, Select } from "../ui";
import { useSay, useTx } from "./bits";
import { AutofillForm, autofillWidth, useAutofill } from "./autofill";
import { entryOut, entryProblem } from "./entry";
import { LIVE } from "@/lib/mode";
import { uploadChosen, uploadTrouble } from "@/lib/live/state";
import { byLink, type Entered, type PaperDetails } from "@/lib/sila/actions";
import { DOC } from "@/lib/sila/catalog";
import { NAMES_SIGNERS, PAPER_BASIS, validBic, validCarrierCode, validLei } from "@/lib/sila/parties";
import { Cites } from "./law";
import type { Me } from "@/lib/sila/me";
import { addPaper, renewPaper } from "@/lib/sila/store";
import type { DocType } from "@/lib/sila/types";
import { newPaperWords, pagesWords } from "@/lib/sila/upload-words";
import { T_PAPER_UPLOAD_UI } from "@/lib/sila/trade-ui";
import { UI } from "@/lib/sila/ui-words";
import { listIn } from "@/lib/i18n";

/** Who issues each of a company's papers in Russia, and how long it runs. */
export const ISSUER: Partial<Record<DocType, { en: string; ar: string; ru?: string; years?: number }>> = {
  CR: { en: "Federal Tax Service", ar: "دائرة الضرائب الاتحادية الروسية", ru: "Федеральная налоговая служба" },
  IL: { en: "Ministry of Industry and Trade of the Russian Federation", ar: "وزارة الصناعة والتجارة في الاتحاد الروسي", ru: "Министерство промышленности и торговли Российской Федерации", years: 1 },
  SIG: { en: "General meeting of participants", ar: "الجمعية العامة للشركاء", ru: "Общее собрание участников" },
  CHAMBERCERT: { en: "Chamber of Commerce and Industry of the Russian Federation", ar: "غرفة التجارة والصناعة في الاتحاد الروسي", ru: "Торгово-промышленная палата Российской Федерации", years: 1 },
  CBL: { en: "Federal Customs Service", ar: "دائرة الجمارك الاتحادية الروسية", ru: "Федеральная таможенная служба" },
};

/** The paper as the demo's example states it: the number the company registered with, its issuer and a year's validity. */
function example(me: Me, type: DocType): Entered {
  const ids = me.org.ids;
  const n = (len: number) => String(Math.abs([...`${me.org.id}${type}`].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 10 ** len).padStart(len, "0");
  const number = type === "CR" ? ids.cr || `CR ${n(6)}` : type === "IL" ? ids.importLicence || `IL-2026-${n(6)}` : type === "CBL" ? ids.brokerLicence || `CB-${n(4)}`
    : type === "SIG" ? `SA-2026-${n(5)}` : type === "CHAMBERCERT" ? `TPP-${n(6)}` : `${type}-${n(5)}`;
  const years = ISSUER[type]?.years;
  return { number, date: new Date().toISOString(), holder: me.org.id, issuingBody: ISSUER[type]?.en, ...(years ? { validUntil: new Date(Date.now() + years * 365 * 864e5).toISOString() } : {}) };
}

/**
 * Giving one of the company's papers: its file (read into its fields in the real product, the sender confirming
 * them), then the company's signature. A paper given before is replaced, the old one kept on the record.
 */
export function PaperUpload({ me, type, onClose }: { me: Me; type: DocType; onClose: () => void }) {
  const { L } = useT();
  const tx = useTx(), say = useSay();
  const st = me.st;
  const [file, setFile] = useState<{ name: string; size?: number; sha256?: string; mime?: string } | null>(null);
  const [entered, setEntered] = useState<Entered | null>(null);
  const auto = useAutofill();
  const [failed, setFailed] = useState("");
  const [sign, setSign] = useState(false);
  // a commercial registration states the company's legal name and address: given with it, as it states them
  const [det, setDet] = useState<PaperDetails>({ name: me.org.name.en, address: me.org.city.en });
  // a bank's licence comes with its BIC and LEI, a carrier's terms with its carrier code
  const [ids, setIds] = useState({ bic: me.org.ids.bic ?? "", lei: me.org.ids.lei ?? "", code: me.org.carrier?.code ?? "", provider: me.org.carrier?.provider ?? "SMDG" as "SMDG" | "NMFTA" });
  // a company that works from request links names who signs for it: its signer on a link picks one of them
  const asksNames = NAMES_SIGNERS.includes(type) && byLink(st, me.org.id);
  const [signers, setSigners] = useState((me.org.signatories ?? []).join("\n"));
  const names = [...new Set(signers.split("\n").map((n) => n.trim().replace(/\s+/g, " ")).filter(Boolean))];
  const namesWrong = asksNames && (!names.length || names.some((n) => n.length < 3));
  const changed: PaperDetails = asksNames ? { signatories: names } : type === "CR" ? { ...(det.name?.trim() && det.name.trim() !== me.org.name.en ? { name: det.name.trim() } : {}), ...(det.address?.trim() && det.address.trim() !== me.org.city.en ? { address: det.address.trim() } : {}) }
    : type === "BANKLIC" ? { bic: ids.bic.trim().toUpperCase(), ...(ids.lei.trim() ? { lei: ids.lei.trim().toUpperCase() } : {}) }
    : type === "CARRIAGE" ? { code: ids.code.trim().toUpperCase(), provider: ids.provider } : {};
  const idsWrong = type === "BANKLIC" ? !validBic(ids.bic) || (!!ids.lei.trim() && !validLei(ids.lei)) : type === "CARRIAGE" ? !validCarrierCode(ids.code) : false;
  const input = useRef<HTMLInputElement>(null);
  const cur = st.papers.find((p) => p.org === me.org.id && p.type === type);
  // a paper registered by its number only is waiting for the paper itself
  const isNew = !cur || !st.docs[cur.doc]?.file;
  const name = L(DOC[type].name);
  const entryWrong = LIVE && file ? (entered ? entryProblem(type, entered, tx) : null) : null;
  const title = isNew ? name : say(newPaperWords(name));
  return (
    <>
      <Modal open={!sign} onClose={onClose} wide={file && LIVE ? autofillWidth(auto) : false} title={title}
        footer={<>{(entryWrong || (file && (idsWrong || namesWrong))) && <span className="me-auto self-center text-[12px] text-muted">{entryWrong ?? (namesWrong ? say(T_PAPER_UPLOAD_UI.nameWhoItAuthorisesTo) : type === "BANKLIC" ? say(T_PAPER_UPLOAD_UI.giveTheBankSBic) : say(T_PAPER_UPLOAD_UI.giveTheCarrierCode))}</span>}<button onClick={onClose} className={btn.ghost}>{say(UI.cancel)}</button><button disabled={!file || idsWrong || namesWrong || (LIVE && (!entered || !!entryWrong))} onClick={() => setSign(true)} className={btn.primary}>{isNew ? say(T_PAPER_UPLOAD_UI.signAndAdd) : say(T_PAPER_UPLOAD_UI.signAndReplace)}</button></>}>
        {PAPER_BASIS[type] && <p className="mb-2 text-[12px] text-muted">{say(T_PAPER_UPLOAD_UI.askedUnder)} <Cites cs={PAPER_BASIS[type]!} /></p>}
        <p className="text-[13px] text-muted">{isNew ? say(T_PAPER_UPLOAD_UI.silaSReviewerChecksIt) : say(T_PAPER_UPLOAD_UI.itReplacesTheCurrentOne)}</p>
        {file && LIVE && entered ? (
          <div className="mt-4"><AutofillForm a={auto} type={type} value={entered} onChange={(read) => {
            // a banking licence's BIC, read by Autofill, goes to the bank's code below
            const { bic, ...e } = read as Entered & { bic?: string };
            if (type === "BANKLIC" && bic && !ids.bic.trim()) setIds((x) => ({ ...x, bic }));
            setEntered(e);
          }} st={st} parties={[]} /></div>
        ) : file ? (
          <div className="mt-4 rounded-xl border border-line bg-surface-2 px-4 py-3 text-[13px]"><span className="font-medium">{file.name}</span><span className="block text-[12px] text-muted">{say(T_PAPER_UPLOAD_UI.readyToSign)}</span></div>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button onClick={() => input.current?.click()} className={btn.secondary}><FileUp className="size-4" />{say(T_PAPER_UPLOAD_UI.chooseTheFile)}</button>
            {!LIVE && <button onClick={() => { setFile({ name: `${DOC[type].name.en}.pdf` }); setEntered(example(me, type)); }} className={btn.secondary}><Sparkles className="size-4" />{say(T_PAPER_UPLOAD_UI.useAnExampleDocument)}</button>}
            {failed && <span role="alert" className="text-[12.5px] text-bad sm:col-span-2">{failed}</span>}
            <input ref={input} type="file" multiple className="hidden" accept=".pdf,image/*" onChange={async (e) => {
              const fs = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (!fs.length) return;
              if (!LIVE) { setFile({ name: fs.length > 1 ? say(pagesWords(fs.length)) : fs[0].name }); setEntered(example(me, type)); return; }
              setFailed("");
              try {
                const { file: f, up } = await uploadChosen(fs);
                // the paper's fields start empty: only what the paper states goes in, typed or read by Autofill (what the
                // company registered is compared with it afterwards, never put in its place)
                const start: Entered = { number: "", date: "", holder: me.org.id, validUntil: "", issuingBody: "" };
                auto.begin(f, up.sha256, type);
                setEntered(start); setFile(up);
              } catch (e) { setFailed(uploadTrouble(fs, tx, e)); }
            }} />
          </div>
        )}
        {file && type === "CR" && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><label htmlFor="p-name" className={labelCls}>{say(T_PAPER_UPLOAD_UI.legalNameAsOnIt)}</label><input id="p-name" value={det.name ?? ""} onChange={(e) => setDet({ ...det, name: e.target.value })} className={field} /></div>
            <div className="sm:col-span-2"><label htmlFor="p-address" className={labelCls}>{say(T_PAPER_UPLOAD_UI.registeredAddressAsOnIt)}</label><input id="p-address" value={det.address ?? ""} onChange={(e) => setDet({ ...det, address: e.target.value })} className={field} /></div>
          </div>
        )}
        {file && asksNames && (
          <div className="mt-4">
            <label htmlFor="p-signatories" className={labelCls}>{say(T_PAPER_UPLOAD_UI.whoItAuthorisesToSign)}</label>
            <textarea id="p-signatories" rows={3} value={signers} onChange={(e) => setSigners(e.target.value)} className={field} />
            <span className="mt-1 block text-[12px] text-muted">{say(T_PAPER_UPLOAD_UI.onYourLinksThePerson)}</span>
          </div>
        )}
        {file && type === "BANKLIC" && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div><label htmlFor="p-bic" className={labelCls}>{say(T_PAPER_UPLOAD_UI.bicSwiftCode)}</label><input id="p-bic" value={ids.bic} onChange={(e) => setIds({ ...ids, bic: e.target.value })} className={`${field} ltr`} maxLength={11} />
              {!!ids.bic.trim() && !validBic(ids.bic) && <span className="mt-1 block text-[12px] text-bad">{say(T_PAPER_UPLOAD_UI.asOnTheLicence4)}</span>}</div>
            <div><label htmlFor="p-lei" className={labelCls}>{say(T_PAPER_UPLOAD_UI.leiIfItHasOne)}</label><input id="p-lei" value={ids.lei} onChange={(e) => setIds({ ...ids, lei: e.target.value })} className={`${field} ltr`} maxLength={20} />
              {!!ids.lei.trim() && !validLei(ids.lei) && <span className="mt-1 block text-[12px] text-bad">{say(T_PAPER_UPLOAD_UI.notAValidLei)}</span>}</div>
          </div>
        )}
        {file && type === "CARRIAGE" && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div><label htmlFor="p-prov" className={labelCls}>{say(T_PAPER_UPLOAD_UI.youCarryAs)}</label>
              <Select id="p-prov" value={ids.provider} onChange={(e) => setIds({ ...ids, provider: e.target.value as "SMDG" | "NMFTA" })} className={field}>
                <option value="SMDG">{say(T_PAPER_UPLOAD_UI.aShippingLineSmdgCode)}</option>
                <option value="NMFTA">{say(T_PAPER_UPLOAD_UI.aCarrierWithoutItsOwn)}</option>
              </Select></div>
            <div><label htmlFor="p-code" className={labelCls}>{say(T_PAPER_UPLOAD_UI.carrierCode)}</label><input id="p-code" value={ids.code} onChange={(e) => setIds({ ...ids, code: e.target.value })} className={`${field} ltr`} maxLength={4} />
              {!!ids.code.trim() && !validCarrierCode(ids.code) && <span className="mt-1 block text-[12px] text-bad">{say(T_PAPER_UPLOAD_UI.n2To4Letters)}</span>}</div>
          </div>
        )}
      </Modal>
      <SignDrawer open={sign} onClose={() => setSign(false)} title={title} act={{ name: "addPaper", subject: type }}
        fields={[{ label: say(T_PAPER_UPLOAD_UI.document), value: name }, { label: say(T_PAPER_UPLOAD_UI.file), value: file?.name ?? "" }, ...(entered?.number ? [{ label: say(T_PAPER_UPLOAD_UI.number), value: entered.number }] : []), ...(changed.name ? [{ label: say(T_PAPER_UPLOAD_UI.legalName), value: changed.name }] : []), ...(changed.address ? [{ label: say(T_PAPER_UPLOAD_UI.registeredAddress), value: changed.address }] : []), ...(changed.bic ? [{ label: "BIC", value: changed.bic, mono: true }] : []), ...(changed.lei ? [{ label: "LEI", value: changed.lei, mono: true }] : []), ...(changed.code ? [{ label: say(T_PAPER_UPLOAD_UI.carrierCode), value: changed.code, mono: true }] : []), ...(changed.signatories?.length ? [{ label: say(T_PAPER_UPLOAD_UI.authorisedToSign), value: listIn(changed.signatories, "en", { and: false }) }] : []), { label: say(UI.company), value: L(me.org.name) }]}
        onSigned={async () => {
          const out = entered ? entryOut(entered) : undefined;
          if (LIVE && file?.sha256 && out) await addPaper(me.actor, type, { name: file.name, size: file.size ?? 0, sha256: file.sha256, mime: file.mime }, out, ...(Object.keys(changed).length ? [changed] : []));
          // the demo's paper: its file's name, kept with it (the demo holds no bytes)
          else if (!LIVE && !isNew) await renewPaper(me.actor, type, file ? { name: file.name, size: file.size ?? 48_000 } : undefined, out, ...(Object.keys(changed).length ? [changed] : []));
          else if (!LIVE) await addPaper(me.actor, type, file ? { name: file.name, size: file.size ?? 48_000 } : undefined, out, ...(Object.keys(changed).length ? [changed] : []));
          onClose();
        }} />
    </>
  );
}
