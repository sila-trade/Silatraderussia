import { notSaid, sentencesOf } from "@core/workflow/text-props";
import { type Bi, type Lang, inLangOf, tidy, ruOf } from "../../../web/src/lib/i18n";
import { MAIL, type MailKind } from "@core/mail";
import type { Doc, Shipment } from "@core/types";
import { goodsSeenBy } from "@core/view";
import { POSTS } from "@core/catalog";
import { hasArrived } from "@core/arrival";
import { fmtDate } from "../../../web/src/lib/format";

// Every e-mail Sila sends, in two languages together (the reader's first when known): Arabic and English, or in the
// Russian deployment Russian and English (a text not yet in Russian reads in English). Plain and short:
// what happened, the one link, and who it is for. E-mails carry links, never documents.

/** `news`: what happened, as the e-mail's first line says it, where the subject names the shipment's conversation. */
export type Rendered = { subject: string; text: string; html: string; news?: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** the language an e-mail is written in: its reader's, which is the deployment's one (countries.ts langOfCountry) */
const orderOf = (lang: Lang): Lang[] => [lang];
/** a text in one language (Russian falls back to English) */
const at = (x: Bi, l: Lang) => inLangOf(x, l);

function render(lang: Lang, subject: Bi, lines: Bi[], link: { url: string; label: Bi } | null, foot?: Bi): Rendered {
  const order = orderOf(lang);
  const text = order.map((l) => [at(subject, l), "", ...lines.map((x) => at(x, l)), ...(link ? ["", `${at(link.label, l)}: ${link.url}`] : []), ...(foot ? ["", at(foot, l)] : [])].join("\n")).join("\n\n— — —\n\n");
  const block = (l: Lang) => `<div dir="${l === "ar" ? "rtl" : "ltr"}" style="font-family:${l === "ar" ? "'IBM Plex Sans Arabic'," : ""}Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#0b1b33;margin:0 0 28px">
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

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const NOT_YOU = b("If you didn't ask for this, you can ignore this e-mail.", "إن لم تطلبوا ذلك فتجاهلوا هذه الرسالة.", "Если вы этого не запрашивали, просто проигнорируйте это письмо.");

export const TEMPLATES = {
  verify: (d: { url: string; name: string }, lang: Lang) => render(lang, b("Confirm your e-mail address", "أكّدوا بريدكم الإلكتروني", "Подтвердите адрес электронной почты"),
    [b(`Hello ${d.name}, confirm this address to finish setting up your Sila account. The link works for 24 hours.`, `مرحباً ${d.name}، أكّدوا هذا العنوان لإكمال إعداد حسابكم في صلة. الرابط صالح لمدة 24 ساعة.`, `Здравствуйте, ${d.name}! Подтвердите этот адрес, чтобы завершить настройку учетной записи Sila. Ссылка действует 24 часа.`)],
    { url: d.url, label: b("Confirm e-mail", "أكّدوا البريد", "Подтвердить адрес") }, NOT_YOU),
  // (`back`: the account was just taken back to this address, after someone changed it: the old password may be known,
  // so the person is told to set a new one now, never that the e-mail may be ignored)
  reset: (d: { url: string; back?: boolean }, lang: Lang) => render(lang, b("Set a new password", "عيّنوا كلمة مرور جديدة", "Задайте новый пароль"),
    [d.back
      ? b("Your Sila account is back on this address, and every session was signed out. Set a new password now: whoever changed your address may know the old one. The link works for one hour, once.", "عاد حسابكم في صلة إلى هذا العنوان، وانتهت كل الجلسات. عيّنوا كلمة مرور جديدة الآن، فقد يعرف كلمة المرور القديمة من غيّر عنوانكم. الرابط صالح لساعة واحدة ولمرة واحدة.", "Ваша учетная запись Sila снова привязана к этому адресу, все сеансы завершены. Задайте новый пароль сейчас: тот, кто изменил ваш адрес, может знать старый. Ссылка действует один час и только один раз.")
      : b("Someone asked to reset the password for this Sila account. The link works for one hour, once.", "طُلب إعادة تعيين كلمة المرور لهذا الحساب في صلة. الرابط صالح لساعة واحدة ولمرة واحدة.", "Кто-то запросил сброс пароля для этой учетной записи Sila. Ссылка действует один час и только один раз.")],
    { url: d.url, label: b("Set a new password", "عيّنوا كلمة المرور", "Задать новый пароль") }, d.back ? undefined : NOT_YOU),
  invite: (d: { url: string; org: Bi; by: Bi }, lang: Lang) => render(lang, b(`${d.by.en} added you to ${d.org.en} on Sila`, `أضافكم ${d.by.ar} إلى ${d.org.ar} في صلة`, `${ruOf(d.by)} добавил(а) вас в ${ruOf(d.org)} на Sila`),
    [b("Set your password to start. The link works for 7 days.", "عيّنوا كلمة المرور للبدء. الرابط صالح لمدة 7 أيام.", "Чтобы начать, задайте пароль. Ссылка действует 7 дней.")],
    { url: d.url, label: b("Accept and set a password", "اقبلوا وعيّنوا كلمة المرور", "Принять и задать пароль") }, NOT_YOU),
  // (to any company that registers from its request link, a supplier, a line, an agent or a forwarder alike: the
  // words hold for each, never "your buyers", manual run 4, M39)
  claim: (d: { url: string; org: Bi }, lang: Lang) => render(lang, b(`Your Sila account for ${d.org.en}`, `حساب ${d.org.ar} في صلة`, `Ваша учетная запись Sila для ${ruOf(d.org)}`),
    [b("Someone asked for a Sila account for your company from one of its request links. Open the link to set your password, and every shipment you are asked to work on in Sila then comes to one place. The link works for 7 days.", "طلب أحدهم حساباً لشركتكم في صلة من أحد روابط طلباتها. افتحوا الرابط لتعيين كلمة المرور، فتصلكم بعدها في مكان واحد كل شحنة يُطلب منكم العمل عليها في صلة. الرابط صالح لمدة 7 أيام.", "Кто-то запросил учетную запись Sila для вашей компании по одной из ее ссылок-запросов. Откройте ссылку, чтобы задать пароль: все поставки, по которым вас попросят работать в Sila, будут собраны в одном месте. Ссылка действует 7 дней.")],
    { url: d.url, label: b("Set up the account", "أعدّوا الحساب", "Настроить учетную запись") }, NOT_YOU),
  // someone asking to join customs from a colleague's link: their address confirmed before a head sees the ask
  joinConfirm: (d: { url: string; org: Bi }, lang: Lang) => render(lang, b(`Confirm your request to join ${d.org.en} on Sila`, `أكّدوا طلب الانضمام إلى ${d.org.ar} في صلة`, `Подтвердите запрос на присоединение к ${ruOf(d.org)} на Sila`),
    [b(`Open the link to confirm this address. Your request then goes to a head at ${d.org.en}, who approves or refuses it. If it is approved, Sila e-mails you to set your sign-in. The link works for 24 hours.`,
      `افتحوا الرابط لتأكيد هذا العنوان. يصل طلبكم بعدها إلى رئيس في ${d.org.ar}، فيوافق عليه أو يرفضه؛ وإن وافق تراسلكم صلة لإعداد دخولكم. الرابط صالح لمدة 24 ساعة.`, `Откройте ссылку, чтобы подтвердить этот адрес. Затем ваш запрос получит руководитель в ${ruOf(d.org)}, который одобрит или отклонит его. Если запрос одобрят, Sila пришлет письмо для настройки входа. Ссылка действует 24 часа.`)],
    { url: d.url, label: b("Confirm and send the request", "أكّدوا وأرسلوا الطلب", "Подтвердить и отправить запрос") }, NOT_YOU),
  joinInvite: (d: { url: string; org: Bi; by: Bi }, lang: Lang) => render(lang, b(`${d.by.en} invites you to join ${d.org.en} on Sila`, `يدعوكم ${d.by.ar} إلى الانضمام إلى ${d.org.ar} في صلة`, `${ruOf(d.by)} приглашает вас присоединиться к ${ruOf(d.org)} на Sila`),
    [b(`Open the link and give your name, and your request goes to a head at ${d.org.en} to approve. Sila then e-mails you to set your sign-in. The link works for 7 days.`,
      `افتحوا الرابط واذكروا اسمكم: يصل طلبكم إلى رئيس في ${d.org.ar} ليوافق عليه، ثم تراسلكم صلة لإعداد دخولكم. الرابط صالح لمدة 7 أيام.`, `Откройте ссылку и укажите свое имя: ваш запрос получит на одобрение руководитель в ${ruOf(d.org)}. Затем Sila пришлет письмо для настройки входа. Ссылка действует 7 дней.`)],
    { url: d.url, label: b("Ask to join", "اطلبوا الانضمام", "Запросить присоединение") }, NOT_YOU),
  joinRefused: (d: { org: Bi }, lang: Lang) => render(lang, b(`Your request to join ${d.org.en} on Sila`, `طلبكم الانضمام إلى ${d.org.ar} في صلة`, `Ваш запрос на присоединение к ${ruOf(d.org)} на Sila`),
    [b(`A head at ${d.org.en} did not approve your request to join. If you think this is a mistake, speak to whoever sent you the link.`, `لم يوافق رئيس في ${d.org.ar} على طلبكم الانضمام. إن رأيتم في ذلك خطأً فراجعوا من أرسل إليكم الرابط.`, `Руководитель в ${ruOf(d.org)} не одобрил ваш запрос на присоединение. Если вы считаете это ошибкой, обратитесь к тому, кто прислал вам ссылку.`)], null, NOT_YOU),
  // the code is in the body only: subjects are logged
  signCode: (d: { code: string; org: Bi }, lang: Lang) => render(lang, b("Your Sila signing code", "رمز التوقيع في صلة", "Ваш код подписи Sila"),
    [b(`Code: ${d.code}`, `الرمز: ${d.code}`, `Код: ${d.code}`),
      b(`Someone signing for ${d.org.en} in Sila asked for it. Type it where you are signing. It works for 10 minutes, once.`, `طلبه من يوقّع عن ${d.org.ar} في صلة. اكتبوه حيث توقّعون. صالح لمدة 10 دقائق ولمرة واحدة.`, `Его запросил сотрудник, подписывающий от имени ${ruOf(d.org)} в Sila. Введите код там, где вы подписываете. Код действует 10 минут и только один раз.`)], null,
    // (anyone signing on a link gets it: a supplier, a forwarder, a line or a bank; a supplier read "at your bank", 7 November)
    b("If no one at your company is signing in Sila now, don't share this code: someone else has your request link. Tell Sila.", "إن لم يكن أحد في شركتكم يوقّع في صلة الآن فلا تشاركوا هذا الرمز: رابط طلبكم لدى غيركم. أبلغوا صلة.", "Если сейчас никто в вашей компании не подписывает документы в Sila, никому не сообщайте этот код: вашей ссылкой-запросом владеет кто-то другой. Сообщите в Sila.")),
  emailChange: (d: { url: string; name: string }, lang: Lang) => render(lang, b("Confirm your new e-mail address", "أكّدوا بريدكم الإلكتروني الجديد", "Подтвердите новый адрес электронной почты"),
    [b(`Hello ${d.name}, open the link to make this your Sila address. Until then nothing changes. The link works for 24 hours.`, `مرحباً ${d.name}، افتحوا الرابط ليصبح هذا عنوانكم في صلة. لا يتغيّر شيء قبل ذلك. الرابط صالح لمدة 24 ساعة.`, `Здравствуйте, ${d.name}! Откройте ссылку, чтобы сделать этот адрес адресом вашей учетной записи Sila. До этого ничего не изменится. Ссылка действует 24 часа.`)],
    { url: d.url, label: b("Confirm the new address", "أكّدوا العنوان الجديد", "Подтвердить новый адрес") }, NOT_YOU),
  emailChanged: (d: { to: string; url?: string }, lang: Lang) => render(lang, b("Your Sila e-mail was changed", "تغيّر بريدكم في صلة", "Адрес электронной почты в Sila изменен"),
    [b(`Your Sila account now uses ${d.to}. Sila writes to you there from now on.`, `يستخدم حسابكم في صلة الآن ${d.to}، وتراسلكم صلة عليه من الآن.`, `Теперь ваша учетная запись Sila использует адрес ${d.to}. С этого момента Sila пишет вам туда.`),
      ...(d.url ? [b("If this wasn't you, take the account back to this address: every session ends and you set a new password. The link works for 7 days.", "إن لم تكونوا أنتم فاستعيدوا الحساب إلى هذا العنوان: تنتهي كل الجلسات وتعيّنون كلمة مرور جديدة. الرابط صالح لمدة 7 أيام.", "Если это были не вы, верните учетную запись на этот адрес: все сеансы завершатся, и вы зададите новый пароль. Ссылка действует 7 дней.")] : [])],
    d.url ? { url: d.url, label: b("Take the account back", "استعيدوا الحساب", "Вернуть учетную запись") } : null,
    // (with the link, its own line says what to do if it wasn't them: one instruction, not two)
    d.url ? undefined : b("If this wasn't you, reset your password now and contact Sila.", "إن لم تكونوا أنتم فأعيدوا تعيين كلمة المرور الآن وتواصلوا مع صلة.", "Если это были не вы, сбросьте пароль сейчас и свяжитесь с Sila.")),
  registerExisting: (d: { signIn: string }, lang: Lang) => render(lang, b("Someone tried to register with your address", "حاول أحدهم التسجيل بعنوانكم", "Кто-то пытался зарегистрироваться с вашим адресом"),
    [b("Someone tried to register a company on Sila with this e-mail address, which already has an account. Nothing was changed. If it was you, sign in, or reset your password from the sign-in page.", "حاول أحدهم تسجيل شركة في صلة بهذا البريد الإلكتروني، وله حساب بالفعل. لم يتغيّر شيء. إن كنتم أنتم فسجّلوا الدخول، أو أعيدوا تعيين كلمة المرور من صفحة الدخول.", "Кто-то пытался зарегистрировать компанию в Sila с этим адресом электронной почты, у которого уже есть учетная запись. Ничего не изменено. Если это были вы, войдите или сбросьте пароль на странице входа.")],
    { url: d.signIn, label: b("Sign in", "تسجيل الدخول", "Войти") }, NOT_YOU),
  passwordChanged: (_d: Record<string, never>, lang: Lang) => render(lang, b("Your password was changed", "تغيّرت كلمة المرور", "Ваш пароль изменен"),
    [b("The password for your Sila account was just changed, and every other session was signed out.", "تغيّرت كلمة مرور حسابكم في صلة للتو، وأُنهيت كل الجلسات الأخرى.", "Пароль вашей учетной записи Sila только что изменен, все остальные сеансы завершены.")], null,
    b("If this wasn't you, reset your password now and contact Sila.", "إن لم تكونوا أنتم فأعيدوا تعيين كلمة المرور الآن وتواصلوا مع صلة.", "Если это были не вы, сбросьте пароль сейчас и свяжитесь с Sila.")),
  mfaChanged: (d: { on: boolean }, lang: Lang) => render(lang, d.on ? b("Two-step sign-in is on", "تم تفعيل الدخول بخطوتين", "Двухэтапный вход включен") : b("Two-step sign-in is off", "تم إيقاف الدخول بخطوتين", "Двухэтапный вход выключен"),
    [d.on ? b("Signing in now also asks for a code from your authenticator app.", "يطلب الدخول الآن أيضاً رمزاً من تطبيق المصادقة.", "Теперь при входе также запрашивается код из приложения-аутентификатора.") : b("Signing in no longer asks for a code.", "لم يعد الدخول يطلب رمزاً.", "Код при входе больше не запрашивается.")], null,
    b("If this wasn't you, reset your password now and contact Sila.", "إن لم تكونوا أنتم فأعيدوا تعيين كلمة المرور الآن وتواصلوا مع صلة.", "Если это были не вы, сбросьте пароль сейчас и свяжитесь с Sila.")),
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
    // the arrival day as the app shows it, in each language (Arabic months, Western digits)
    at: ship.eta ? { en: fmtDate(ship.eta, "en"), ar: fmtDate(ship.eta, "ar") } : undefined, arrived: hasArrived(ship) };
}

/**
 * The conversation an e-mail about a shipment belongs to, the same for every e-mail to one person about it (the owner, 7
 * November: one shipment, one conversation in the inbox): the shipment's number and the other side of it, from the
 * importer's supplier or to the supplier's buyer, or the importer's name for anyone else on the file. Never what changes
 * as the file goes on (its goods are named from the supplier's invoice once it is in), which would split the conversation.
 */
export function fileTopic(id: string, side: "from" | "to" | "of", other?: Bi): Bi {
  const name = other && (other.en.trim() || other.ar.trim()) ? { en: other.en.trim() || other.ar.trim(), ar: other.ar.trim() || other.en.trim() } : undefined;
  if (!name) return b(`Shipment ${id}`, `الشحنة ${id}`, `Поставка ${id}`);
  return side === "from" ? b(`Shipment ${id} from ${name.en}`, `الشحنة ${id} من ${name.ar}`, `Поставка ${id} от ${ruOf(name)}`)
    : side === "to" ? b(`Shipment ${id} to ${name.en}`, `الشحنة ${id} إلى ${name.ar}`, `Поставка ${id} для ${ruOf(name)}`)
    : b(`Shipment ${id} · ${name.en}`, `الشحنة ${id} · ${name.ar}`, `Поставка ${id} · ${ruOf(name)}`);
}

/**
 * A workflow e-mail (mail.ts): who it is for, what happened (the subject and its line), the file it is about, what the
 * reader is asked to do, and the one button. A request link's e-mail is for a party without an account; the others
 * are for someone working in Sila.
 */
/** The request's sentences the line doesn't say: all of it where the two languages don't have as many sentences. */
function askLeft(ask: Bi, said: Bi): Bi | undefined {
  const en = sentencesOf(ask.en), ar = sentencesOf(ask.ar), keep = notSaid(ask.en, said.en);
  if (keep.length === en.length) return ask;
  // (each language on its own where they don't have as many: mail-templates.test.ts keeps them in step)
  if (en.length !== ar.length) { const k = notSaid(ask.ar, said.ar); return keep.length || k.length ? { en: keep.map((i) => en[i]).join(" "), ar: k.map((i) => ar[i]).join(" ") } : undefined; }
  return keep.length ? { en: keep.map((i) => en[i]).join(" "), ar: keep.map((i) => ar[i]).join(" ") } : undefined;
}

export function workflowMail(d: { kind: MailKind; subject: Bi; body?: Bi; lines?: Bi[]; url: string; to: Bi; link: boolean; file?: FileFacts; many?: boolean; topic?: Bi; account?: boolean }, lang: Lang): Rendered {
  // someone working in Sila gets the seat's wording where the kind has one; a link party the link's; several events in
  // one e-mail (`many`) are asked nothing beyond the button, as each kind's ask is about one
  const k = !d.link && MAIL[d.kind].seat ? MAIL[d.kind].seat! : MAIL[d.kind];
  const t = d.many ? { cta: k.cta } as { ask?: Bi; cta: Bi } : k;
  const order = orderOf(lang);
  // (an invitation to a company Sila knows only by its e-mail names nobody: "Hello there," and "مرحباً،", never "مرحباً ،")
  const hello = b(d.to.en.trim() ? `Hello ${d.to.en.trim()},` : "Hello,", d.to.ar.trim() ? `مرحباً ${d.to.ar.trim()}،` : "مرحباً،", at(d.to, "ru").trim() ? `Здравствуйте, ${at(d.to, "ru").trim()}!` : "Здравствуйте!");
  // the event's heading, less the file's reference a notice title ends on ("… sends you an order · SF-26-01002"): the box
  // below opens with it (manual run 3, 15 November)
  const off = (x: Bi): Bi => (d.file ? { en: x.en.replace(` · ${d.file.id}`, ""), ar: x.ar.replace(` · ${d.file.id}`, ""), ru: x.ru?.replace(` · ${d.file.id}`, "") } : x);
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
  const foot = d.kind === "invite_broker" || d.kind === "invite_client" ? b("You get this e-mail because a company named you on Sila. If you don't know it, you can ignore this e-mail.", "تصلكم هذه الرسالة لأن شركة سمّتكم في صلة. إن لم تعرفوها فتجاهلوا الرسالة.", "Вы получили это письмо, потому что компания указала вас в Sila. Если вы ее не знаете, просто проигнорируйте письмо.")
    : d.kind === "digest" ? b("You get this e-mail once a day when there is something new for you in Sila. You can turn it off in your settings.", "تصلكم هذه الرسالة مرة في اليوم عند وجود جديد لكم في صلة، ويمكنكم إيقافها من إعداداتكم.", "Это письмо приходит раз в день, когда в Sila появляется что-то новое для вас. Его можно отключить в настройках.")
    // (what Sila is, to a party that may never have heard of it: a supplier abroad's first e-mail was a link from an
    // unknown platform, 7 November)
    // (an account is needed by a company that has one or that an eBL passes through: policy.ts worksWithoutAccount)
    : d.link ? b(`Sila is the platform this shipment's documents are handled on${d.account ? "" : ", and you need no account"}. This link is for ${d.to.en}. Sila carries documents inside the platform only: this e-mail holds the link, never a document.`, `صلة هي المنصة التي تُدار فيها مستندات هذه الشحنة${d.account ? "" : "، ولا تحتاجون إلى حساب"}. هذا الرابط لـ${d.to.ar}. تنقل صلة المستندات داخل المنصة فقط: هذه الرسالة تحمل الرابط ولا تحمل أي مستند.`, `Sila — платформа, на которой ведутся документы этой поставки${d.account ? "" : "; учетная запись вам не нужна"}. Эта ссылка предназначена для ${ruOf(d.to)}. Sila передает документы только внутри платформы: в этом письме — ссылка, а не документ.`)
    : b("You get this e-mail because you work on this in Sila. Sila carries documents inside the platform only, never by e-mail.", "تصلكم هذه الرسالة لأنكم تعملون على ذلك في صلة. تنقل صلة المستندات داخل المنصة فقط، ولا ترسلها بالبريد أبداً.", "Вы получили это письмо, потому что работаете над этим в Sila. Sila передает документы только внутри платформы и никогда по электронной почте.");
  // (the box's arrival row is left out when the event's own line gives the arrival date: "New dates", "Arrived 15 Nov",
  // then "Arrived: the Big Port of Saint Petersburg · 15 Nov 2026" under it, audit 15 November)
  const arrivalSaid = !!said && /\barriv(?:es|ed|ing)\b[^.]*\b\d{1,2} [A-Z][a-z]{2}\b/i.test(said.en);
  const facts = (l: Lang): [string, string][] => d.file ? [
    [l === "ar" ? "الملف" : l === "ru" ? "Досье" : "File", d.file.id],
    [l === "ar" ? "البضاعة" : l === "ru" ? "Товары" : "Goods", at(d.file.goods, l)],
    ...(d.file.arrives && !arrivalSaid ? [[l === "ar" ? "الوصول" : l === "ru" ? (d.file.arrived ? "Прибыл" : "Прибытие") : d.file.arrived ? "Arrived" : "Arrives", `${at(d.file.arrives, l)}${d.file.at ? ` · ${at(d.file.at, l)}` : ""}`] as [string, string]] : []),
  ] : [];
  const text = order.map((l) => [at(hello, l), "", at(head, l), ...(said ? [at(said, l)] : []), ...facts(l).map(([k, v]) => `${k}: ${v}`), ...lines.map((x) => `- ${at(x, l)}`),
    ...(ask ? ["", at(ask, l)] : []), "", `${at(t.cta, l)}: ${d.url}`, "", at(foot, l)].join("\n")).join("\n\n— — —\n\n");
  const block = (l: Lang) => `<div dir="${l === "ar" ? "rtl" : "ltr"}" style="font-family:${l === "ar" ? "'IBM Plex Sans Arabic'," : ""}Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#0b1b33;margin:0 0 28px;text-align:${l === "ar" ? "right" : "left"}">
<p style="margin:0 0 10px;color:#5b6b82">${esc(at(hello, l))}</p>
<p style="font-size:17px;font-weight:600;margin:0 0 8px">${esc(at(head, l))}</p>
${said ? `<p style="margin:0 0 12px">${esc(at(said, l))}</p>` : ""}
${d.file ? `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:12px 0;border:1px solid #dbe5f0;border-radius:10px;border-collapse:separate;background:#f7fafd">${facts(l).map(([k, v]) => `<tr><td style="padding:7px 12px;color:#5b6b82;font-size:13px;width:90px;vertical-align:top">${esc(k)}</td><td style="padding:7px 12px;font-size:14px">${esc(v)}</td></tr>`).join("")}</table>` : ""}
${lines.length ? `<ul style="margin:8px 0 12px;padding-${l === "ar" ? "right" : "left"}:18px">${lines.map((x) => `<li style="margin:0 0 6px">${esc(at(x, l))}</li>`).join("")}</ul>` : ""}
${ask ? `<p style="margin:12px 0 0">${esc(at(ask, l))}</p>` : ""}
<p style="margin:18px 0"><a href="${esc(d.url)}" style="display:inline-block;background:#0f5fd7;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600">${esc(at(t.cta, l))}</a></p>
${foot ? `<p style="margin:16px 0 0;color:#5b6b82;font-size:13px">${esc(at(foot, l))}</p>` : ""}</div>`;
  const html = `<!doctype html><html><body style="background:#f4f8fc;padding:24px"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #dbe5f0;border-radius:14px;padding:28px">
<p style="font-family:Inter,Arial,sans-serif;font-weight:600;font-size:18px;color:#0b1b33;margin:0 0 20px">Sila</p>
${order.map(block).join('<hr style="border:none;border-top:1px solid #dbe5f0;margin:0 0 24px">')}
</div></body></html>`;
  // (about a shipment, its conversation names it: the news is the e-mail's first line under the greeting)
  const both = (x: Bi) => order.map((l) => at(x, l)).join(" · ");
  return { subject: both(d.topic ?? d.subject), text: tidy(text), html: tidy(html), news: both(head) };
}
