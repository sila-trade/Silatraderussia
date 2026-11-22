"use client";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { useSay } from "@/components/sila/bits";
import { Card, CardHeader, Tabs } from "@/components/ui";
import { BODIES, BODY, bodyName, type BodyId, cite, type Instrument, INSTRUMENTS } from "@/lib/sila/law";
import { DOC } from "@/lib/sila/catalog";
import { REQUIREMENTS, type Requirement, triggerText } from "@/lib/sila/regulation";
import type { Bi } from "@/lib/i18n";
import { GroupBack, GroupList } from "./groups";
import { Cites } from "./law";
import { heldWords, instrumentsHeldWords, kgacAgencyWords, requirementsWords, withDepartmentsWords } from "@/lib/sila/watch-words";
import { L_LAW_CORPUS_UI } from "@/lib/sila/library-ui";
import { L_LAW_KINDS_UI } from "@/lib/sila/library-ui";

// Sila's regulatory corpus on the admin's rules page (docs/adr/0025): the bodies that take part in an import, the
// instruments they act under (the texts Sila holds, article by article, and those it only cites), and the requirements
// the rules read on a file, each with the articles it rests on.

const STAGE: Record<Requirement["stage"], Bi> = {
  "before-import": L_LAW_KINDS_UI.beforeImporting, "before-shipment": L_LAW_KINDS_UI.beforeShipping, "with-documents": L_LAW_KINDS_UI.withTheDocuments,
  "on-arrival": L_LAW_KINDS_UI.onArrival, "before-release": L_LAW_KINDS_UI.beforeRelease,
};

/** The instruments by what they are, as practice sorts them: the GCC's, Kuwait's laws, its decrees and resolutions,
 * customs' instructions, the agencies' lists and guides, the international rules, the government's e-services. */
const KINDS: { key: string; name: Bi; holds: (i: Instrument) => boolean }[] = [
  // Russia's and the EAEU's (law-ru.ts), each act where its own law sorts it
  { key: "eaeu", name: L_LAW_KINDS_UI.eaeuTreatyCodeAndDecisions, holds: (i) => i.jurisdiction === "eaeu" && i.kind !== "technical-regulation" },
  { key: "eaeu-tr", name: L_LAW_KINDS_UI.eaeuTechnicalRegulations, holds: (i) => i.jurisdiction === "eaeu" && i.kind === "technical-regulation" },
  { key: "ru-laws", name: L_LAW_KINDS_UI.russianFederalLawsAndCodes, holds: (i) => i.jurisdiction === "ru" && i.kind === "law" },
  { key: "ru-acts", name: L_LAW_KINDS_UI.russianDecreesAndBankActs, holds: (i) => i.jurisdiction === "ru" && i.kind !== "law" },
  { key: "gcc", name: L_LAW_KINDS_UI.gccLawsAndAgreements, holds: (i) => i.kind === "gcc-law" || (i.kind === "agreement" && i.body === "gcc") },
  { key: "laws", name: L_LAW_KINDS_UI.lawsAndDecreeLaws, holds: (i) => ["law", "decree-law", "amiri-decree"].includes(i.kind) },
  { key: "resolutions", name: L_LAW_KINDS_UI.decreesResolutionsAndDecisions, holds: (i) => ["ministerial-resolution", "decision", "regulation"].includes(i.kind) },
  { key: "customs", name: L_LAW_KINDS_UI.customsInstructionsAndTheTariff, holds: (i) => i.kind === "instruction" || i.kind === "data" },
  { key: "lists", name: L_LAW_KINDS_UI.listsGuidesAndTechnicalRegulations, holds: (i) => ["list", "guideline", "technical-regulation"].includes(i.kind) },
  { key: "international", name: L_LAW_KINDS_UI.internationalConventionsAndRules, holds: (i) => ["convention", "rules", "model-law", "standard"].includes(i.kind) || (i.kind === "agreement" && i.body !== "gcc") },
  { key: "services", name: L_LAW_KINDS_UI.governmentEServices, holds: (i) => i.kind === "service" },
];
const kindOf = (i: Instrument) => KINDS.find((k) => k.holds(i))?.key ?? "other";

export function LawCorpus() {
  const { L } = useT();
  const say = useSay();
  const [view, setView] = useState<"requirements" | "instruments" | "bodies">("requirements");
  // the body or the kind open, one at a time
  const [open, setOpen] = useState("");
  const show = (v: typeof view) => { setView(v); setOpen(""); };
  const held = INSTRUMENTS.filter((i) => i.text !== "reference");
  const kinds = [...KINDS, { key: "other", name: L_LAW_KINDS_UI.other, holds: () => false }].map((k) => ({ ...k, of: INSTRUMENTS.filter((i) => kindOf(i) === k.key) })).filter((k) => k.of.length);
  // the requirements by the body that decides them, and by its authority (a department's under the ministry or authority
  // it is part of), in the order Sila lists the bodies
  const by = new Map<BodyId, Requirement[]>();
  for (const r of REQUIREMENTS) by.set(r.body, [...(by.get(r.body) ?? []), r]);
  const top = (id: BodyId) => BODY[id]?.parent ?? id;
  const authorities = [...new Set([...BODIES.map((x) => x.id), ...by.keys()].map(top))].filter((a) => [...by.keys()].some((x) => top(x) === a));
  const within = (a: BodyId) => [...by].filter(([x]) => top(x) === a).sort(([x], [y]) => (x === a ? -1 : y === a ? 1 : 0));
  return (
    <div className="space-y-4">
      <Tabs value={view} onChange={show} label={say(L_LAW_CORPUS_UI.regulatoryCorpus)} items={[
        { value: "requirements", label: say(L_LAW_CORPUS_UI.requirements), count: REQUIREMENTS.length },
        { value: "instruments", label: say(L_LAW_CORPUS_UI.instruments), count: INSTRUMENTS.length },
        { value: "bodies", label: say(L_LAW_CORPUS_UI.bodies), count: BODIES.filter((x) => x.kgac?.length || x.id === "kgac").length },
      ]} />
      {view === "requirements" && !open && (
        <Card>
          <CardHeader title={say(L_LAW_CORPUS_UI.requirementsByBody)} count={REQUIREMENTS.length} />
          <GroupList label={say(L_LAW_CORPUS_UI.bodies)} onOpen={setOpen} groups={authorities.map((a) => {
            const deps = within(a).filter(([x]) => x !== a).length;
            return { key: a as string, name: L(bodyName(a)), count: within(a).reduce((n, [, rs]) => n + rs.length, 0), sub: deps ? say(withDepartmentsWords(deps)) : undefined };
          })} />
        </Card>
      )}
      {view === "requirements" && open && (
        <Card>
          <GroupBack all={say(L_LAW_CORPUS_UI.allBodies)} here={L(bodyName(open as BodyId))} count={within(open as BodyId).reduce((n, [, rs]) => n + rs.length, 0)} onBack={() => setOpen("")} />
          {within(open as BodyId).map(([body, rs]) => (
            <div key={body}>
              {/* (a department's own, under its name; the authority's own first, under none) */}
              {body !== open && <div className="border-t border-line bg-surface-2/60 px-5 py-1.5 text-[12px] font-semibold text-muted">{L(bodyName(body))}</div>}
              <ul className="divide-y divide-line">
                {rs.map((r) => (
                  <li key={r.id} className="px-5 py-3 text-[12.5px]">
                    <div className="text-fg">{L(r.what)}</div>
                    <div className="mt-0.5 text-muted">{L(triggerText(r.when))} · {L(STAGE[r.stage])}{r.unmet ? <> · {say(L_LAW_CORPUS_UI.otherwise)}: {L(r.unmet.what)}</> : null}</div>
                    {r.ask && !r.onList && <div className="text-muted">{say(L_LAW_CORPUS_UI.onTheChecklist)}: {L(r.ask.label ?? DOC[r.doc!].name)}</div>}
                    {r.onList && <div className="text-muted">{say(L_LAW_CORPUS_UI.appliesWhereItIsOn)} {L(r.onList)}</div>}
                    <Cites cs={r.cite} className="block" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Card>
      )}
      {view === "instruments" && !open && (
        <Card>
          <CardHeader title={say(L_LAW_CORPUS_UI.instruments)} count={INSTRUMENTS.length} sub={say(instrumentsHeldWords(held.length))} />
          <GroupList label={say(L_LAW_CORPUS_UI.kindsOfInstrument)} onOpen={setOpen} groups={kinds.map((k) => {
            const n = k.of.filter((i) => i.text !== "reference").length;
            return { key: k.key, name: L(k.name), count: k.of.length, sub: n ? say(heldWords(n)) : undefined };
          })} />
        </Card>
      )}
      {view === "instruments" && open && (
        <Card>
          <GroupBack all={say(L_LAW_CORPUS_UI.allInstruments)} here={L(kinds.find((k) => k.key === open)?.name ?? L_LAW_KINDS_UI.text)} count={kinds.find((k) => k.key === open)?.of.length ?? 0} onBack={() => setOpen("")} />
          <ul className="divide-y divide-line">
            {(kinds.find((k) => k.key === open)?.of ?? []).map((i) => (
              <li key={i.id} className="px-5 py-3 text-[12.5px]">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium text-fg">{L(i.title)}</span>
                  <span className="text-muted">{i.text === "reference" ? say(L_LAW_CORPUS_UI.cited) : i.text === "partial" ? say(L_LAW_CORPUS_UI.heldInPart) : say(L_LAW_CORPUS_UI.heldInFull)}{i.status === "superseded" ? say(L_LAW_CORPUS_UI.superseded) : i.status === "unverified" ? say(L_LAW_CORPUS_UI.notVerified) : ""}</span>
                </div>
                <div className="mt-0.5 text-muted">{L(BODY[i.body] ? bodyName(i.body) : i.short)}{i.kuwaitOnly ? say(L_LAW_CORPUS_UI.itsSiteAnswersOnlyFrom) : ""}</div>
                {i.via && <div className="text-faint">{L(i.via)}</div>}
                <div className="mt-0.5 flex flex-wrap gap-x-3">
                  {i.text !== "reference" && <Cites cs={cite(i.id)} />}
                  <a href={i.source} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-[12px] text-accent-text hover:underline">{say(L_LAW_CORPUS_UI.source)} <ExternalLink className="size-3" /></a>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {view === "bodies" && (
        <Card>
          <CardHeader title={say(L_LAW_CORPUS_UI.bodiesInAnImport)} />
          <ul className="divide-y divide-line">
            {BODIES.filter((x) => x.kgac?.length || x.id === "kgac").map((x) => (
              <li key={x.id} className="px-5 py-3 text-[12.5px]">
                <div className="font-medium text-fg">{L(bodyName(x.id))}</div>
                <div className="mt-0.5 text-muted">{L(x.role)}</div>
                <div className="text-faint">{x.kgac?.length ? say(kgacAgencyWords(x.kgac)) : ""}{x.systems?.length ? `${x.kgac?.length ? " · " : ""}${x.systems.map((s) => L(s)).join(" · ")}` : ""} · {say(requirementsWords((by.get(x.id) ?? []).length))}</div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
