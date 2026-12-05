import type { Bi } from "../i18n";
import { addedOnWords, apiKeysWords, companyPapersWords, keyDatesWords, setUpOnWords } from "./account-words";

// A person's own account page (app/account/page.tsx), as data: each card's title, where it stands and its rows, from
// what Sila holds for them (their seat, how they sign in as Keycloak holds it, their API keys). The page lays the cards
// out with Keycloak's steps and its forms, and decides nothing.

const b = (en: string, ru?: string): Bi => ({ en, ru });

export type AccountCredential = { id: string; name: string; createdAt: string | null };
export type AccountCredentials = { password: boolean; codes: AccountCredential[]; recovery: boolean; passkeys: AccountCredential[] };
export type AccountKey = { id: string; name: string; access: "read" | "act"; hint: string; orgName: Bi | null; createdAt: string; expiresAt: string; lastUsedAt: string | null; live: boolean };
type Seat = { ws: string; orgName: Bi };

/**
 * A seat a person's API key may be made in and used from: a trader's or a broker's, for their own systems (docs/adr/0027);
 * never a customs officer's or Sila's own, whose sessions end after 30 idle minutes (QA SEC-16).
 */
export const keySeat = (ws: string) => ws === "trade" || ws === "broker";

/** A key's access, as its row and the form name it. */
export const KEY_ACCESS: Record<AccountKey["access"], { name: Bi; line: Bi }> = {
  read: { name: b("Read only", "Только чтение"), line: b("Reads your files and their changes, as you see them.", "Читает ваши досье и их изменения так, как их видите вы.") },
  act: { name: b("Read and act", "Чтение и действия"), line: b("Also does what you can do in Sila, except what you sign.", "Также выполняет действия, доступные вам в Sila, кроме подписания.") },
};

/** The person's API keys at `org` (ApiKeysCard): each acts as them in the seat it was made in (docs/adr/0027). */
export function apiKeysCard(org: string, keys: AccountKey[] | null) {
  return {
    title: b("API keys", "API-ключи"),
    sub: apiKeysWords(org),
    // (making one takes signing in again; back here, the key is shown this once)
    formNote: b("You sign in again first. Then Sila shows the key once.", "Сначала вы снова входите в систему. Затем Sila один раз покажет ключ."),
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
    title: b("Account and security", "Учетная запись и безопасность"),
    email: { title: b("E-mail", "Электронная почта"), sub: b("You sign in with it, and Sila writes to you there at every company you work for.", "С ее помощью вы входите в систему, и на нее Sila пишет вам по всем компаниям, в которых вы работаете.") },
    // the company this seat works for: its papers and details are the company's, kept on its account
    papers: seat && (seat.ws === "trade" || broker) ? {
      title: broker ? b("Office papers", "Документы офиса") : b("Company papers", "Документы компании"),
      line: companyPapersWords(broker, L(seat.orgName)),
      open: `/${seat.ws}/papers/`,
      team: broker ? { href: "/broker/team/", label: b("Team", "Команда") } : { href: "/trade/settings/", label: b("Company and team", "Компания и команда") },
    } : undefined,
    twoStep: {
      title: b("Two-step sign-in", "Двухэтапный вход"),
      status: codes.length ? b("On", "Включено") : undefined,
      sub: b("Signing in also asks for a code from an authenticator app on your phone.", "При входе также запрашивается код из приложения-аутентификатора на вашем телефоне."),
      rows: codes.map((c) => ({ data: { id: c.id }, name: c.name ? b(c.name) : b("Authenticator app", "Приложение-аутентификатор"), when: c.createdAt ? setUpOnWords(c.createdAt) : undefined })),
      act: codes.length ? b("Add another app", "Добавить еще одно приложение") : b("Set it up", "Настроить"),
      recovery: codes.length ? (creds?.recovery ? b("New recovery codes", "Новые коды восстановления") : b("Recovery codes", "Коды восстановления")) : undefined,
      note: codes.length ? b("Recovery codes sign you in if you lose your phone. Each works once.", "Коды восстановления позволяют войти, если вы потеряли телефон. Каждый действует один раз.") : undefined,
    },
    passkeys: {
      title: b("Passkeys", "Ключи доступа"),
      count: passkeys.length || undefined,
      sub: b("Sign in and sign with your fingerprint, face or device PIN. The key stays on your device.", "Входите и подписывайте с помощью отпечатка пальца, лица или PIN-кода устройства. Ключ остается на вашем устройстве."),
      rows: passkeys.map((k) => ({ data: { id: k.id, name: k.name }, name: k.name ? b(k.name) : b("Passkey", "Ключ доступа"), when: k.createdAt ? addedOnWords(k.createdAt) : undefined })),
      act: b("Add a passkey", "Добавить ключ доступа"),
    },
    // the person's API keys act as them in the seat they were made in (docs/adr/0027)
    keys: seat && keySeat(seat.ws) ? apiKeysCard(L(seat.orgName), o.keys) : undefined,
    daily: o.daily === undefined ? undefined : {
      title: b("Daily e-mail", "Ежедневное письмо"),
      sub: b("Once a morning, what is new for you on Sila, with a link. Never a document.", "Каждое утро — что нового для вас в Sila, со ссылкой. Сами документы в письмо не вкладываются."),
      on: o.daily,
    },
    zone: { title: b("Time zone", "Часовой пояс"), sub: b("Times on Sila show in this zone. Dates and deadlines stay Moscow's days.", "Время в Sila показывается в этом поясе. Даты и сроки считаются по московскому времени.") },
    password: { title: b("Password", "Пароль"), sub: b("At least 12 characters.", "Не менее 12 символов.") },
    data: { title: b("Your data", "Ваши данные"), sub: b("What Sila holds about you, in one file: your account and how you sign in, sessions, signatures, the documents you sent, your messages and notices, what you did in Sila and the e-mails it sent you.", "Все, что Sila хранит о вас, в одном файле: ваша учетная запись и способ входа, сеансы, подписи, отправленные вами документы, ваши сообщения и уведомления, ваши действия в Sila и письма, которые она вам отправила.") },
    signOut: { line: b("Sign out of Sila on this device.", "Выйти из Sila на этом устройстве.") },
  };
}
export type AccountPage = ReturnType<typeof accountPage>;
