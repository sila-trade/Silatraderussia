import { msg, renderBi, fragment } from "./msg";
import { type Bi, listBi, ruOf } from "../i18n";
import { fmtDate } from "../format";
import { COUNTRY, DOC } from "./catalog";
import type { LineReference } from "./kb";
import { BODY, bodyName } from "./law";
import { measureSaid } from "./regulation/antidumping";
import { triggerText, type Requirement } from "./regulation";
import { codeName, dotted, type TnvedLine, lineName, type PrefGroup } from "./tariff";
import { specificDutyWords } from "./watch-words";

// The library's pages (components/sila/kb.tsx), as data: one tariff line with everything Sila applies to it. The
// screens lay it out with the search and the tariff's categories, and decide nothing.

const b = (en: string, ru?: string): Bi => ({ en, ru });

const STAGE: Record<Requirement["stage"], Bi> = {
  "before-import": b("before importing", "до ввоза"), "before-shipment": b("before shipping", "до отгрузки"), "with-documents": b("with the documents", "вместе с документами"),
  "on-arrival": b("on arrival", "по прибытии"), "before-release": b("before release", "до выпуска"), "after-release": b("after release", "после выпуска"),
};
const bodyOf = (body: string): Bi => (BODY[body as keyof typeof BODY] ? bodyName(body as never) : b(body));

/** One requirement on the line: what, who, when, where it applies, what follows if unmet, and its document. */
const requirementRow = (x: Requirement, conditional: boolean) => {
  const body = bodyOf(x.body), by = b(`${body.en} · ${STAGE[x.stage].en}`, `${body.ru ?? body.en} · ${STAGE[x.stage].ru ?? STAGE[x.stage].en}`);
  const where = conditional ? triggerText(x.when) : undefined, unmet = x.unmet?.what;
  return {
    data: { id: x.id, cite: x.cite },
    what: x.what,
    line: fragment(msg("libraryPage.requirementRow.1", { by: { text: by }, where: { text: where ?? { en: "", ru: "" } }, unmet: { text: unmet ?? { en: "", ru: "" } }, where2: { key: where ? "yes" : "no" }, unmet2: { key: unmet ? "yes" : "no" } })),
    doc: x.doc && DOC[x.doc] ? (() => { const d = x.ask?.label ?? DOC[x.doc].name; return renderBi(msg("libraryPage.requirementRow.2", { d: { text: d } })); })() : undefined,
    list: x.onList ? renderBi(msg("libraryPage.requirementRow.3", { onList: { text: x.onList } })) : undefined,
  };
};

/** A tariff line as the library shows it (kb.tsx Line). */
/** The EAEU's tariff preference on a line, as its card says it: the list that covers it, wholly or in part ("из"). */
function prefNote(p: NonNullable<TnvedLine["pref"]>): Bi {
  const said = (g: PrefGroup, word: Bi): Bi | undefined => (!p[g] ? undefined : p[g] === "whole" ? word
    : renderBi(msg("libraryPage.prefPart", { word: { text: word } })));
  return listBi([said("developing", b("75% of the rate on goods of a developing country using the EAEU's tariff preferences, with their document of origin", "75% ставки на товары развивающейся страны — пользователя системы тарифных преференций ЕАЭС, при документе о происхождении")),
    said("least", b("none on goods of a least developed country using them, with their document of origin", "без пошлины на товары наименее развитой страны — пользователя этой системы, при документе о происхождении"))].filter((x): x is Bi => !!x), { and: false });
}
export function lineCard(r: LineReference) {
  const { line } = r;
  // the heading, then the subheading where the tariff words it apart
  const heading = codeName(line.code.slice(0, 4)), sub = codeName(line.code.slice(0, 6));
  // (the heading's first clause: its exclusions and the goods of its other subheadings are the tariff's, not this line's)
  const clause = (x: string) => x.split(/[;]/)[0].replace(/[.,:]\s*$/, "").trim();
  const h = heading ? `${dotted(line.code.slice(0, 4))} ` : "";
  const where = b([heading && `${h}${clause(heading.en)}`, sub && sub.en !== heading?.en ? `${dotted(line.code.slice(0, 6))} ${sub.en}` : ""].filter(Boolean).join(" · "), [heading && `${h}${clause(ruOf(heading))}`, sub && ruOf(sub) !== heading?.en ? `${dotted(line.code.slice(0, 6))} ${ruOf(sub)}` : ""].filter(Boolean).join(" · "));
  const country = (c: string) => COUNTRY[c] ?? b(c);
  const reqs = [...r.always.map((x) => requirementRow(x, false)), ...r.depends.map((x) => requirementRow(x, true))];
  return {
    data: { code: line.code },
    name: lineName(line),
    where,
    duty: {
      label: b("Customs duty", "Таможенная пошлина"),
      value: line.rate === null ? specificDutyWords(line.note)
        : line.note ? fragment(msg("libraryPage.rateWithNote", { rate: { n: line.rate }, note: { code: line.note } }))
        : fragment(msg("libraryPage.lineCard.1", { rate: { n: line.rate } })),
      // (a rate a note to the ЕТТ sets until a day says so: the duty estimate takes the rate of the declaration's day, QA RF-02)
      // (and one a note sets from a decision's entry into force the portal doesn't date yet: not applied until it does, QA L2-04)
      note: line.until || line.pending || line.pref ? listBi([line.until ? renderBi(msg("libraryPage.rateUntil", { date: { date: line.until } })) : undefined,
        line.pending ? renderBi(msg("libraryPage.ratePending", { decision: { code: line.pending } })) : undefined,
        line.pref ? prefNote(line.pref) : undefined].filter((x): x is Bi => !!x), { and: false }) : undefined,
    },
    released: { label: b("Released by", "Выпуск разрешает"), value: r.agencies.length ? listBi(r.agencies, { and: false }) : b("Customs alone", "Только таможня"), conformity: r.conformity },
    unit: { label: b("Unit", "Единица"), value: line.unit },
    bans: r.bans.length ? { label: b("Import prohibited by", "Ввоз запрещен:"), value: listBi(r.bans, { and: false }) } : undefined,
    antiDumping: r.antiDumping.map((m) => ({
      data: { law: m.law },
      title: b("Anti-dumping duty", "Антидемпинговая пошлина"),
      sub: m.only ? fragment(msg("libraryPage.lineCard.2", { fmtDate: { text: measureSaid(m, fmtDate) }, only: { text: m.only } })) : measureSaid(m, fmtDate),
      origins: Object.entries(m.origins).map(([c, o]) => ({
        data: { country: c, named: o.named },
        name: country(c),
        annex: o.annex !== undefined ? { line: b("The cooperating companies the instruction's annex lists", "Сотрудничающие компании, перечисленные в приложении к инструкции"), rate: o.annex } : undefined,
        others: { line: b("Every other producer or exporter", "Все прочие производители или экспортеры"), rate: o.others },
      })),
    })),
    requirements: {
      title: b("What the bodies require", "Что требуют органы"), count: reqs.length,
      sub: b("On this line, with the articles each rests on.", "По этой позиции, со статьями, на которых основано каждое требование."),
      empty: reqs.length ? undefined : b("Nothing beyond what every import needs: the invoice, the transport document and the declaration.", "Ничего сверх того, что нужно для любого ввоза: инвойс, транспортный документ и декларация."),
      rows: reqs,
    },
    tests: r.groups.length ? {
      title: b("Tests and certificates", "Испытания и сертификаты"), count: r.groups.length,
      rows: r.groups.map(({ group: g, accepts }) => ({
        data: { id: g.id, tests: g.tests },
        goods: g.goods, body: bodyOf(g.agency),
        // (in English by semicolons: a proof's own name may hold a comma)
        accepts: accepts.length ? b(`Accepts: ${accepts.map((x) => x.en).join("; ")}`, `Принимает: ${accepts.map((x) => ruOf(x)).join("; ")}`) : undefined,
        note: g.note,
      })),
    } : undefined,
  };
}
export type LineCard = ReturnType<typeof lineCard>;

