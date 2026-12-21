import { notSaid, sentencesOf } from "@core/workflow/text-props";
import { type Bi, type Lang, inLangOf, tidy, ruOf, ruN } from "../../../web/src/lib/i18n";
import { MAIL, addressedAs, type MailKind } from "@core/mail";
import type { Doc, Shipment } from "@core/types";
import { goodsSeenBy } from "@core/view";
import { POSTS } from "@core/catalog";
import { hasArrived } from "@core/arrival";
import { fmtDate } from "../../../web/src/lib/format";

// Every e-mail Sila sends, in its reader's language: Russian, or English for a reader abroad who chose it (a text not
// yet in Russian reads in English). Plain and short:
// what happened, the one link, and who it is for. E-mails carry links, never documents.

/** `news`: what happened, as the e-mail's first line says it, where the subject names the shipment's conversation. */
export type Rendered = { subject: string; text: string; html: string; news?: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** the two languages an e-mail is written in, the reader's first: English for whoever chose it, else Russian first
 * (the owner, 30 November: Russian first, English beside it for a party abroad) */
const orderOf = (lang: Lang): Lang[] => (lang === "en" ? ["en", "ru"] : ["ru", "en"]);
/** a text in one language (Russian falls back to English) */
const at = (x: Bi, l: Lang) => inLangOf(x, l);

function render(lang: Lang, subject: Bi, lines: Bi[], link: { url: string; label: Bi } | null, foot?: Bi): Rendered {
  const order = orderOf(lang);
  const text = order.map((l) => [at(subject, l), "", ...lines.map((x) => at(x, l)), ...(link ? ["", `${at(link.label, l)}: ${link.url}`] : []), ...(foot ? ["", at(foot, l)] : [])].join("\n")).join("\n\n— — —\n\n");
  const block = (l: Lang) => `<div dir="ltr" style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#0b1b33;margin:0 0 28px">
<p style="font-size:17px;font-weight:600;margin:0 0 12px">${esc(at(subject, l))}</p>
${lines.map((x) => `<p style="margin:0 0 10px">${esc(at(x, l))}</p>`).join("\n")}
${link ? `<p style="margin:18px 0"><a href="${esc(link.url)}" style="display:inline-block;background:#0f5fd7;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600">${esc(at(link.label, l))}</a></p>` : ""}
${foot ? `<p style="margin:16px 0 0;color:#5b6b82;font-size:13px">${esc(at(foot, l))}</p>` : ""}</div>`;
  const html = `<!doctype html><html><body style="background:#f4f8fc;padding:24px"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #dbe5f0;border-radius:14px;padding:28px">
<p style="font-family:Inter,Arial,sans-serif;font-weight:600;font-size:18px;color:#0b1b33;margin:0 0 20px">Sila</p>
${order.map(block).join('<hr style="border:none;border-top:1px solid #dbe5f0;margin:0 0 24px">')}
</div></body></html>`;
  return { subject: order.map((l) => at(subject, l)).join(" · "), text: tidy(text), html: tidy(html) };
}

const b = (en: string, ru?: string): Bi => ({ en, ru });
const NOT_YOU = b("If you didn't ask for this, you can ignore this e-mail.", "Если вы этого не запрашивали, просто проигнорируйте это письмо.");

export const TEMPLATES = {
  verify: (d: { url: string; name: string }, lang: Lang) => render(lang, b("Confirm your e-mail address", "Подтвердите адрес электронной почты"),
    [b(`Hello ${d.name}, confirm this address to finish setting up your Sila account. The link works for 24 hours.`, `Здравствуйте, ${addressedAs(d.name)}! Подтвердите этот адрес, чтобы завершить настройку учетной записи Sila. Ссылка действует 24 часа.`)],
    { url: d.url, label: b("Confirm e-mail", "Подтвердить адрес") }, NOT_YOU),
  // (`back`: the account was just taken back to this address, after someone changed it: the old password may be known,
  // so the person is told to set a new one now, never that the e-mail may be ignored)
  reset: (d: { url: string; back?: boolean }, lang: Lang) => render(lang, b("Set a new password", "Задайте новый пароль"),
    [d.back
      ? b("Your Sila account is back on this address, and every session was signed out. Set a new password now: whoever changed your address may know the old one. The link works for one hour, once.", "Ваша учетная запись Sila снова привязана к этому адресу, все сеансы завершены. Задайте новый пароль сейчас: тот, кто изменил ваш адрес, может знать старый. Ссылка действует один час и только один раз.")
      : b("Someone asked to reset the password for this Sila account. The link works for one hour, once.", "Кто-то запросил сброс пароля для этой учетной записи Sila. Ссылка действует один час и только один раз.")],
    { url: d.url, label: b("Set a new password", "Задать новый пароль") }, d.back ? undefined : NOT_YOU),
  invite: (d: { url: string; org: Bi; by: Bi }, lang: Lang) => render(lang, b(`${d.by.en} added you to ${d.org.en} on Sila`, `${ruOf(d.by)} приглашает вас в ${ruOf(d.org)} на Sila`),
    [b("Set your password to start. The link works for 7 days.", "Чтобы начать, задайте пароль. Ссылка действует 7 дней.")],
    { url: d.url, label: b("Accept and set a password", "Принять и задать пароль") }, NOT_YOU),
  // (to any company that registers from its request link, a supplier, a line, an agent or a forwarder alike: the
  // words hold for each, never "your buyers", manual run 4, M39)
  claim: (d: { url: string; org: Bi }, lang: Lang) => render(lang, b(`Your Sila account for ${d.org.en}`, `Ваша учетная запись Sila для ${ruOf(d.org)}`),
    [b("Someone asked for a Sila account for your company from one of its request links. Open the link to set your password, and every shipment you are asked to work on in Sila then comes to one place. The link works for 7 days.", "Кто-то запросил учетную запись Sila для вашей компании по одной из ее ссылок на запросы. Откройте ссылку, чтобы задать пароль: все поставки, по которым вас попросят работать в Sila, будут собраны в одном месте. Ссылка действует 7 дней.")],
    { url: d.url, label: b("Set up the account", "Настроить учетную запись") }, NOT_YOU),
  // someone asking to join customs from a colleague's link: their address confirmed before a head sees the ask
  joinConfirm: (d: { url: string; org: Bi }, lang: Lang) => render(lang, b(`Confirm your request to join ${d.org.en} on Sila`, `Подтвердите запрос на присоединение к ${ruOf(d.org)} на Sila`),
    [b(`Open the link to confirm this address. Your request then goes to a head at ${d.org.en}, who approves or refuses it. If it is approved, Sila e-mails you to set your sign-in. The link works for 24 hours.`, `Откройте ссылку, чтобы подтвердить этот адрес. Затем ваш запрос получит руководитель в ${ruOf(d.org)}, который одобрит или отклонит его. Если запрос одобрят, Sila пришлет письмо для настройки входа. Ссылка действует 24 часа.`)],
    { url: d.url, label: b("Confirm and send the request", "Подтвердить и отправить запрос") }, NOT_YOU),
  joinInvite: (d: { url: string; org: Bi; by: Bi }, lang: Lang) => render(lang, b(`${d.by.en} invites you to join ${d.org.en} on Sila`, `${ruOf(d.by)} приглашает вас присоединиться к ${ruOf(d.org)} на Sila`),
    [b(`Open the link and give your name, and your request goes to a head at ${d.org.en} to approve. Sila then e-mails you to set your sign-in. The link works for 7 days.`, `Откройте ссылку и укажите свое имя: ваш запрос получит на одобрение руководитель в ${ruOf(d.org)}. Затем Sila пришлет письмо для настройки входа. Ссылка действует 7 дней.`)],
    { url: d.url, label: b("Ask to join", "Запросить присоединение") }, NOT_YOU),
  joinRefused: (d: { org: Bi }, lang: Lang) => render(lang, b(`Your request to join ${d.org.en} on Sila`, `Ваш запрос на присоединение к ${ruOf(d.org)} на Sila`),
    [b(`A head at ${d.org.en} did not approve your request to join. If you think this is a mistake, speak to whoever sent you the link.`, `Руководитель в ${ruOf(d.org)} не одобрил ваш запрос на присоединение. Если вы считаете это ошибкой, обратитесь к тому, кто прислал вам ссылку.`)], null, NOT_YOU),
  // the code is in the body only: subjects are logged
  signCode: (d: { code: string; org: Bi }, lang: Lang) => render(lang, b("Your Sila signing code", "Ваш код подписи Sila"),
    [b(`Code: ${d.code}`, `Код: ${d.code}`),
      b(`Someone signing for ${d.org.en} in Sila asked for it. Type it where you are signing. It works for 10 minutes, once.`, `Его запросил сотрудник, подписывающий от имени ${ruOf(d.org)} в Sila. Введите код там, где вы подписываете. Код действует 10 минут и только один раз.`)], null,
    // (anyone signing on a link gets it: a supplier, a forwarder, a line or a bank; a supplier read "at your bank", 7 November)
    b("If no one at your company is signing in Sila now, don't share this code: someone else has your request link. Tell Sila.", "Если сейчас никто в вашей компании не подписывает документы в Sila, никому не сообщайте этот код: вашей ссылкой на запрос владеет кто-то другой. Сообщите в Sila.")),
  emailChange: (d: { url: string; name: string }, lang: Lang) => render(lang, b("Confirm your new e-mail address", "Подтвердите новый адрес электронной почты"),
    [b(`Hello ${d.name}, open the link to make this your Sila address. Until then nothing changes. The link works for 24 hours.`, `Здравствуйте, ${addressedAs(d.name)}! Откройте ссылку, чтобы сделать этот адрес адресом вашей учетной записи Sila. До этого ничего не изменится. Ссылка действует 24 часа.`)],
    { url: d.url, label: b("Confirm the new address", "Подтвердить новый адрес") }, NOT_YOU),
  emailChanged: (d: { to: string; url?: string }, lang: Lang) => render(lang, b("Your Sila e-mail was changed", "Адрес электронной почты в Sila изменен"),
    [b(`Your Sila account now uses ${d.to}. Sila writes to you there from now on.`, `Теперь ваша учетная запись Sila использует адрес ${d.to}. С этого момента Sila пишет вам туда.`),
      ...(d.url ? [b("If this wasn't you, take the account back to this address: every session ends and you set a new password. The link works for 7 days.", "Если это были не вы, верните учетную запись на этот адрес: все сеансы завершатся, и вы зададите новый пароль. Ссылка действует 7 дней.")] : [])],
    d.url ? { url: d.url, label: b("Take the account back", "Вернуть учетную запись") } : null,
    // (with the link, its own line says what to do if it wasn't them: one instruction, not two)
    d.url ? undefined : b("If this wasn't you, reset your password now and contact Sila.", "Если это были не вы, сбросьте пароль сейчас и свяжитесь с Sila.")),
  registerExisting: (d: { signIn: string }, lang: Lang) => render(lang, b("Someone tried to register with your address", "Кто-то пытался зарегистрироваться с вашим адресом"),
    [b("Someone tried to register a company on Sila with this e-mail address, which already has an account. Nothing was changed. If it was you, sign in, or reset your password from the sign-in page.", "Кто-то пытался зарегистрировать компанию в Sila с этим адресом электронной почты, у которого уже есть учетная запись. Ничего не изменено. Если это были вы, войдите или сбросьте пароль на странице входа.")],
    { url: d.signIn, label: b("Sign in", "Войти") }, NOT_YOU),
  passwordChanged: (_d: Record<string, never>, lang: Lang) => render(lang, b("Your password was changed", "Ваш пароль изменен"),
    [b("The password for your Sila account was just changed, and every other session was signed out.", "Пароль вашей учетной записи Sila только что изменен, все остальные сеансы завершены.")], null,
    b("If this wasn't you, reset your password now and contact Sila.", "Если это были не вы, сбросьте пароль сейчас и свяжитесь с Sila.")),
  // a closed file's records are destroyed after their period; the importer may download what it needs first (A6-08, В-38)
  retention: (d: { file: string; closed: string; on: string; url: string }, lang: Lang) => render(lang, b(`File ${d.file}: Sila deletes its records on ${d.on}`, `Досье ${d.file}: Sila удалит его записи ${d.on}`),
    [b(`The file ${d.file} closed on ${d.closed}. Sila keeps a closed file's records for five years, then deletes the file, its documents and their stored files. Names and contacts in the log of commands and in the evidence ledger's records are made anonymous; the fingerprints and numbers stay.`,
      `Досье ${d.file} закрыто ${d.closed}. Sila хранит записи закрытого досье пять лет, затем удаляет досье, его документы и сохраненные файлы. Имена и контакты в журнале команд и в записях реестра доказательств обезличиваются; отпечатки и номера остаются.`),
      b("Download the documents you need before then: the law asks a company to keep its own records for five years (Tax Code art. 23, Federal Law 402-FZ art. 29).", "Скачайте нужные документы до этой даты: закон обязывает саму компанию хранить свои записи пять лет (НК РФ ст. 23, 402-ФЗ ст. 29).")],
    { url: d.url, label: b("Open the file", "Открыть досье") }),
  // past the hour's e-mails to an address (burst.ts RECIPIENT_HOURLY), one at the hour's end says how many more there
  // were; they are in Sila (A5-05, В-36)
  heldHour: (d: { n: number; max: number; url: string }, lang: Lang) => render(lang,
    b(`${d.n} more ${d.n === 1 ? "update" : "updates"} on Sila`, `Еще ${d.n} ${ruN(d.n, ["событие", "события", "событий"])} в Sila`),
    [b(`Sila sends an address at most ${d.max} e-mails an hour, and this hour's were used. The ${d.n} ${d.n === 1 ? "update" : "updates"} after them ${d.n === 1 ? "was" : "were"} not e-mailed: you will find them in Sila.`,
      `Sila отправляет на один адрес не больше ${d.max} ${ruN(d.max, ["письма", "писем", "писем"])} в час, и за этот час они исчерпаны. О ${d.n} ${ruN(d.n, ["событии", "событиях", "событиях"])} после них писем не было: они в Sila.`)],
    { url: d.url, label: b("Open Sila", "Открыть Sila") }),
  mfaChanged: (d: { on: boolean }, lang: Lang) => render(lang, d.on ? b("Two-step sign-in is on", "Двухэтапный вход включен") : b("Two-step sign-in is off", "Двухэтапный вход выключен"),
    [d.on ? b("Signing in now also asks for a code from your authenticator app.", "Теперь при входе также запрашивается код из приложения-аутентификатора.") : b("Signing in no longer asks for a code.", "Код при входе больше не запрашивается.")], null,
    b("If this wasn't you, reset your password now and contact Sila.", "Если это были не вы, сбросьте пароль сейчас и свяжитесь с Sila.")),
};
export type Template = keyof typeof TEMPLATES;

/** What a workflow e-mail is about: the file, as its parties know it. */
/** `arrived`: the goods are in, so the arrival line reads "Arrived" (run K, 10 November: "Arrives: … 10 Nov" once they had) */
export type FileFacts = { id: string; goods: Bi; arrives?: Bi; at?: Bi; arrived?: boolean };
/**
 * The box an e-mail about a file carries (File, Goods, Arrives), as its reader sees the file: one source for the outbox
 * that sends it and the walks that read it, so the walks check the e-mail people get, box and all (manual run 1, round
 * 2: the walks read the e-mail without its box, and a line repeating the goods above it went unseen, D895).
 */
export function fileFacts(docs: Record<string, Doc>, ship: Shipment, to: string): FileFacts {
  return { id: ship.id, goods: goodsSeenBy({ docs }, ship, to), arrives: POSTS[ship.post]?.name,
    // the arrival day as the app shows it, in each language
    at: ship.eta ? { en: fmtDate(ship.eta, "en"), ru: fmtDate(ship.eta, "ru") } : undefined, arrived: hasArrived(ship) };
}

/**
 * The conversation an e-mail about a shipment belongs to, the same for every e-mail to one person about it (the owner, 7
 * November: one shipment, one conversation in the inbox): the shipment's number and the other side of it, from the
 * importer's supplier or to the supplier's buyer, or the importer's name for anyone else on the file. Never what changes
 * as the file goes on (its goods are named from the supplier's invoice once it is in), which would split the conversation.
 */
export function fileTopic(id: string, side: "from" | "to" | "of", other?: Bi): Bi {
  const en = other?.en.trim() || other?.ru?.trim() || "";
  const name = en ? { en, ru: other?.ru?.trim() || en } : undefined;
  if (!name) return b(`Shipment ${id}`, `Поставка ${id}`);
  return side === "from" ? b(`Shipment ${id} from ${name.en}`, `Поставка ${id} от ${ruOf(name)}`)
    : side === "to" ? b(`Shipment ${id} to ${name.en}`, `Поставка ${id} для ${ruOf(name)}`)
    : b(`Shipment ${id} · ${name.en}`, `Поставка ${id} · ${ruOf(name)}`);
}

/**
 * A workflow e-mail (mail.ts): who it is for, what happened (the subject and its line), the file it is about, what the
 * reader is asked to do, and the one button. A request link's e-mail is for a party without an account; the others
 * are for someone working in Sila.
 */
/** The request's sentences the line doesn't say: all of it where the two languages don't have as many sentences. */
function askLeft(ask: Bi, said: Bi): Bi | undefined {
  const askRu = ask.ru ?? ask.en, saidRu = said.ru ?? said.en;
  const en = sentencesOf(ask.en), ru = sentencesOf(askRu), keep = notSaid(ask.en, said.en);
  if (keep.length === en.length) return ask;
  // (each language on its own where they don't have as many: mail-templates.test.ts keeps them in step)
  if (en.length !== ru.length) { const k = notSaid(askRu, saidRu); return keep.length || k.length ? { en: keep.map((i) => en[i]).join(" "), ru: k.map((i) => ru[i]).join(" ") } : undefined; }
  return keep.length ? { en: keep.map((i) => en[i]).join(" "), ru: keep.map((i) => ru[i]).join(" ") } : undefined;
}

export function workflowMail(d: { kind: MailKind; subject: Bi; body?: Bi; lines?: Bi[]; url: string; to: Bi; link: boolean; file?: FileFacts; many?: boolean; topic?: Bi; account?: boolean }, lang: Lang): Rendered {
  // someone working in Sila gets the seat's wording where the kind has one; a link party the link's; several events in
  // one e-mail (`many`) are asked nothing beyond the button, as each kind's ask is about one
  const k = !d.link && MAIL[d.kind].seat ? MAIL[d.kind].seat! : MAIL[d.kind];
  const t = d.many ? { cta: k.cta } as { ask?: Bi; cta: Bi } : k;
  const order = orderOf(lang);
  // (an invitation to a company Sila knows only by its e-mail names nobody: "Hello," and "Здравствуйте!")
  const hello = b(d.to.en.trim() ? `Hello ${d.to.en.trim()},` : "Hello,", at(d.to, "ru").trim() ? `Здравствуйте, ${addressedAs(at(d.to, "ru"))}!` : "Здравствуйте!");
  // the event's heading, less the file's reference a notice title ends on ("… sends you an order · SF-26-01002"): the box
  // below opens with it (manual run 3, 15 November)
  const off = (x: Bi): Bi => (d.file ? { en: x.en.replace(` · ${d.file.id}`, ""), ru: x.ru?.replace(` · ${d.file.id}`, "") } : x);
  const head = off(d.subject);
  // (a listed line that opens on the box's own file, "Shipment SF-26-01003: Routers… from …", is the box again: a
  // single file's ask listed it under its File and Goods; manual run 4, M53)
  const lines = (d.lines ?? []).filter((x) => !(d.file && new RegExp(`^(?:Shipment )?${d.file.id}\\b`).test(x.en.trim())));
  // the event's own line, unless it only repeats the subject or the file (its reference and goods are in the box below)
  const said = d.body && d.body.en.trim() && d.body.en !== d.subject.en && !(d.file && d.body.en.startsWith(d.file.id)) ? d.body : undefined;
  // what the reader is asked, less what the event's line says already, in its words or in others (a supplier was told
  // twice to confirm the money arrived, 7 November; a bank twice that the documents come once it agrees, 10 November):
  // sentence by sentence, the English deciding for both languages where they have as many
  const ask = t.ask && said ? askLeft(t.ask, said) : t.ask;
  const foot = d.kind === "invite_broker" || d.kind === "invite_client" ? b("You get this e-mail because a company named you on Sila. If you don't know it, you can ignore this e-mail.", "Вы получили это письмо, так как компания указала вас в Sila. Если вы ее не знаете, просто проигнорируйте письмо.")
    : d.kind === "digest" ? b("You get this e-mail once a day when there is something new for you in Sila. You can turn it off in your settings.", "Это письмо приходит раз в день, когда в Sila появляется что-то новое для вас. Его можно отключить в настройках.")
    // (what Sila is, to a party that may never have heard of it: a supplier abroad's first e-mail was a link from an
    // unknown platform, 7 November)
    // (an account is needed by a company that has one or that an eBL passes through: policy.ts worksWithoutAccount)
    : d.link ? b(`Sila is the platform this shipment's documents are handled on${d.account ? "" : ", and you need no account"}. This link is for ${d.to.en}. Sila carries documents inside the platform only: this e-mail holds the link, never a document.`, `Sila — платформа, на которой ведутся документы этой поставки${d.account ? "" : "; учетная запись вам не нужна"}. Эта ссылка предназначена для ${ruOf(d.to)}. Sila передает документы только внутри платформы: в этом письме — ссылка, а не документ.`)
    : b("You get this e-mail because you work on this in Sila. Sila carries documents inside the platform only, never by e-mail.", "Вы получили это письмо, так как участвуете в этой работе в Sila. Sila передает документы только внутри платформы и никогда по электронной почте.");
  // (the box's arrival row is left out when the event's own line gives the arrival date: "New dates", "Arrived 15 Nov",
  // then "Arrived: the Big Port of Saint Petersburg · 15 Nov 2026" under it, audit 15 November)
  const arrivalSaid = !!said && /\barriv(?:es|ed|ing)\b[^.]*\b\d{1,2} [A-Z][a-z]{2}\b/i.test(said.en);
  const facts = (l: Lang): [string, string][] => d.file ? [
    [l === "ru" ? "Досье" : "File", d.file.id],
    [l === "ru" ? "Товары" : "Goods", at(d.file.goods, l)],
    ...(d.file.arrives && !arrivalSaid ? [[l === "ru" ? (d.file.arrived ? "Прибыло" : "Прибытие") : d.file.arrived ? "Arrived" : "Arrives", `${at(d.file.arrives, l)}${d.file.at ? ` · ${at(d.file.at, l)}` : ""}`] as [string, string]] : []),
  ] : [];
  // (a link's e-mail opens on the choice of language: the link opens the same request in it and remembers it for the address, В-34)
  const choose = d.link && d.url.includes("?t=") ? [{ lang: "en" as Lang, label: "Read in English", url: `${d.url}&lang=en` }, { lang: "ru" as Lang, label: "Читать по-русски", url: `${d.url}&lang=ru` }] : [];
  const text = (choose.length ? `${choose.map((c) => `${c.label}: ${c.url}`).join(" · ")}\n\n` : "") + order.map((l) => [at(hello, l), "", at(head, l), ...(said ? [at(said, l)] : []), ...facts(l).map(([k, v]) => `${k}: ${v}`), ...lines.map((x) => `- ${at(x, l)}`),
    ...(ask ? ["", at(ask, l)] : []), "", `${at(t.cta, l)}: ${d.url}`, "", at(foot, l)].join("\n")).join("\n\n— — —\n\n");
  const block = (l: Lang) => `<div dir="ltr" style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#0b1b33;margin:0 0 28px;text-align:left">
<p style="margin:0 0 10px;color:#5b6b82">${esc(at(hello, l))}</p>
<p style="font-size:17px;font-weight:600;margin:0 0 8px">${esc(at(head, l))}</p>
${said ? `<p style="margin:0 0 12px">${esc(at(said, l))}</p>` : ""}
${d.file ? `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:12px 0;border:1px solid #dbe5f0;border-radius:10px;border-collapse:separate;background:#f7fafd">${facts(l).map(([k, v]) => `<tr><td style="padding:7px 12px;color:#5b6b82;font-size:13px;width:90px;vertical-align:top">${esc(k)}</td><td style="padding:7px 12px;font-size:14px">${esc(v)}</td></tr>`).join("")}</table>` : ""}
${lines.length ? `<ul style="margin:8px 0 12px;padding-left:18px">${lines.map((x) => `<li style="margin:0 0 6px">${esc(at(x, l))}</li>`).join("")}</ul>` : ""}
${ask ? `<p style="margin:12px 0 0">${esc(at(ask, l))}</p>` : ""}
<p style="margin:18px 0"><a href="${esc(d.url)}" style="display:inline-block;background:#0f5fd7;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600">${esc(at(t.cta, l))}</a></p>
${foot ? `<p style="margin:16px 0 0;color:#5b6b82;font-size:13px">${esc(at(foot, l))}</p>` : ""}</div>`;
  const html = `<!doctype html><html><body style="background:#f4f8fc;padding:24px"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #dbe5f0;border-radius:14px;padding:28px">
<p style="font-family:Inter,Arial,sans-serif;font-weight:600;font-size:18px;color:#0b1b33;margin:0 0 20px">Sila</p>
${choose.length ? `<p style="font-family:Inter,Arial,sans-serif;font-size:13px;margin:0 0 20px">${choose.map((c) => `<a href="${esc(c.url)}" style="color:#0f5fd7">${esc(c.label)}</a>`).join(" · ")}</p>` : ""}
${order.map(block).join('<hr style="border:none;border-top:1px solid #dbe5f0;margin:0 0 24px">')}
</div></body></html>`;
  // (about a shipment, its conversation names it: the news is the e-mail's first line under the greeting)
  const both = (x: Bi) => order.map((l) => at(x, l)).join(" · ");
  return { subject: both(d.topic ?? d.subject), text: tidy(text), html: tidy(html), news: both(head) };
}
