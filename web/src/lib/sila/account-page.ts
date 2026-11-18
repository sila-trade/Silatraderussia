import type { Bi } from "../i18n";
import { addedOnWords, apiKeysWords, companyPapersWords, keyDatesWords, setUpOnWords } from "./account-words";

// A person's own account page (app/account/page.tsx), as data: each card's title, where it stands and its rows, from
// what Sila holds for them (their seat, how they sign in as Keycloak holds it, their API keys). The page lays the cards
// out with Keycloak's steps and its forms, and decides nothing.

const b = (en: string, ar: string): Bi => ({ en, ar });

export type AccountCredential = { id: string; name: string; createdAt: string | null };
export type AccountCredentials = { password: boolean; codes: AccountCredential[]; recovery: boolean; passkeys: AccountCredential[] };
export type AccountKey = { id: string; name: string; access: "read" | "act"; hint: string; orgName: Bi | null; createdAt: string; expiresAt: string; lastUsedAt: string | null; live: boolean };
type Seat = { ws: string; orgName: Bi };

/** A key's access, as its row and the form name it. */
export const KEY_ACCESS: Record<AccountKey["access"], { name: Bi; line: Bi }> = {
  read: { name: b("Read only", "قراءة فقط"), line: b("Reads your files and their changes, as you see them.", "يقرأ ملفاتكم وتغيّراتها كما ترونها.") },
  act: { name: b("Read and act", "قراءة وتصرّف"), line: b("Also does what you can do in Sila, except what you sign.", "يفعل أيضاً ما يمكنكم فعله في صلة، عدا ما توقّعونه.") },
};

/** The person's API keys at `org` (ApiKeysCard): each acts as them in the seat it was made in (docs/adr/0027). */
export function apiKeysCard(org: string, keys: AccountKey[] | null) {
  return {
    title: b("API keys", "مفاتيح API"),
    sub: apiKeysWords(org),
    // (making one takes signing in again; back here, the key is shown this once)
    formNote: b("You sign in again first. Then Sila shows the key once.", "تسجّلون الدخول مجدداً أولاً، ثم تعرض صلة المفتاح مرة واحدة."),
    rows: (keys ?? []).filter((k) => k.live).map((k) => ({ data: { id: k.id, name: k.name, hint: k.hint }, access: KEY_ACCESS[k.access].name, org: k.orgName ?? undefined, dates: keyDatesWords(k) })),
  };
}

/** The account page for one person: `seat` the company they work for here, `daily` their morning e-mail where they get
 * one, `creds` how they sign in (until it loads, none), `keys` their live API keys. Names come in as the reader's
 * language shows them (`L`). */
export function accountPage(o: { seat?: Seat; daily?: boolean; creds: AccountCredentials | null; keys: AccountKey[] | null; L: (x: Bi) => string }) {
  const { seat, creds, L } = o;
  const codes = creds?.codes ?? [], passkeys = creds?.passkeys ?? [];
  const broker = seat?.ws === "broker";
  return {
    title: b("Account and security", "الحساب والأمان"),
    email: { title: b("E-mail", "البريد الإلكتروني"), sub: b("You sign in with it, and Sila writes to you there at every company you work for.", "تسجّلون الدخول به، وتراسلكم صلة عليه في كل شركة تعملون لها.") },
    // the company this seat works for: its papers and details are the company's, kept on its account
    papers: seat && (seat.ws === "trade" || broker) ? {
      title: broker ? b("Office papers", "أوراق المكتب") : b("Company papers", "أوراق الشركة"),
      line: companyPapersWords(broker, L(seat.orgName)),
      open: `/${seat.ws}/papers/`,
      team: broker ? { href: "/broker/team/", label: b("Team", "الفريق") } : { href: "/trade/settings/", label: b("Company and team", "الشركة والفريق") },
    } : undefined,
    twoStep: {
      title: b("Two-step sign-in", "الدخول بخطوتين"),
      status: codes.length ? b("On", "مفعّل") : undefined,
      sub: b("Signing in also asks for a code from an authenticator app on your phone.", "يطلب الدخول أيضاً رمزاً من تطبيق مصادقة على هاتفكم."),
      rows: codes.map((c) => ({ data: { id: c.id }, name: c.name ? b(c.name, c.name) : b("Authenticator app", "تطبيق المصادقة"), when: c.createdAt ? setUpOnWords(c.createdAt) : undefined })),
      act: codes.length ? b("Add another app", "أضيفوا تطبيقاً آخر") : b("Set it up", "أعدّوه"),
      recovery: codes.length ? (creds?.recovery ? b("New recovery codes", "رموز استرداد جديدة") : b("Recovery codes", "رموز الاسترداد")) : undefined,
      note: codes.length ? b("Recovery codes sign you in if you lose your phone. Each works once.", "تُدخلكم رموز الاسترداد إن فقدتم هاتفكم. يعمل كل منها مرة واحدة.") : undefined,
    },
    passkeys: {
      title: b("Passkeys", "مفاتيح المرور"),
      count: passkeys.length || undefined,
      sub: b("Sign in and sign with your fingerprint, face or device PIN. The key stays on your device.", "سجّلوا الدخول ووقّعوا ببصمتكم أو وجهكم أو رمز جهازكم. يبقى المفتاح على جهازكم."),
      rows: passkeys.map((k) => ({ data: { id: k.id, name: k.name }, name: k.name ? b(k.name, k.name) : b("Passkey", "مفتاح مرور"), when: k.createdAt ? addedOnWords(k.createdAt) : undefined })),
      act: b("Add a passkey", "أضيفوا مفتاح مرور"),
    },
    // the person's API keys act as them in the seat they were made in (docs/adr/0027)
    keys: seat ? apiKeysCard(L(seat.orgName), o.keys) : undefined,
    daily: o.daily === undefined ? undefined : {
      title: b("Daily e-mail", "البريد اليومي"),
      sub: b("Once a morning, what is new for you on Sila, with a link. Never a document.", "مرة كل صباح، الجديد لكم في صلة مع رابط، ولا يحمل أي مستند."),
      on: o.daily,
    },
    zone: { title: b("Time zone", "المنطقة الزمنية"), sub: b("Times on Sila show in this zone. Dates and deadlines stay Kuwait's days.", "تظهر الأوقات في صلة بهذه المنطقة. وتبقى التواريخ والمواعيد النهائية بأيام الكويت.") },
    password: { title: b("Password", "كلمة المرور"), sub: b("At least 12 characters.", "12 حرفاً على الأقل.") },
    data: { title: b("Your data", "بياناتكم"), sub: b("What Sila holds about you, in one file: your account and how you sign in, sessions, signatures, the documents you sent, your messages and notices, what you did in Sila and the e-mails it sent you.", "ما تحتفظ به صلة عنكم في ملف واحد: حسابكم وطريقة دخولكم وجلساتكم وتوقيعاتكم والمستندات التي أرسلتموها ورسائلكم وإشعاراتكم وما قمتم به في صلة والرسائل التي أرسلتها إليكم.") },
    signOut: { line: b("Sign out of Sila on this device.", "تسجيل الخروج من صلة على هذا الجهاز.") },
  };
}
export type AccountPage = ReturnType<typeof accountPage>;
