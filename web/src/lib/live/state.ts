"use client";
import { useEffect, useSyncExternalStore } from "react";
import { replaceState, setTransport } from "../sila/store";
import { reportProblem } from "../problems";
import type { CommandName } from "../sila/actions";
import type { State } from "../sila/types";
import { setEnv } from "../sila/env";
import { mergeFiles, type Caps } from "../sila/merge";
import { linkDoneWords } from "../sila/link-words";
import type { Bi } from "../i18n";
import { api, ApiError, linkToken, readHeaders } from "./api";
import { takeSignature } from "./sign";
import { keyFor } from "./keys";
import { CONTACT } from "../sila/home";
import { msg, renderBi } from "../sila/msg";

import { ruOf, lowerFirstRu } from "../i18n";
// The viewer's slice of Sila, from the server. Each action runs on this copy first (instant), then on the server, whose
// answer replaces it; changes others make arrive as server-sent events and refresh it (docs/architecture §3, §5).

type StateResponse = { state: State; viewer: unknown; me: { org: string; person: string }; older?: number; more?: number; sandbox?: boolean; ebl?: false; register?: boolean; claimSent?: string; only?: string[]; cursor?: string; caps?: Caps;
  posts?: string[] | "all"; postCounts?: Record<string, number> };
/** what a change asks the screen to fetch again: its files and what its lists gained, everything, or nothing */
type Refresh = { files: string[] } | { all: true } | { none: true };

// The state carries the files still moving and the ones finished in the last 90 days. A file opened by its address
// that it doesn't carry is asked for by name; the whole history when a list asks for it. Both stay asked for until the
// person signs in as someone else.
const wanted = new Set<string>();
let history = false;
let older = 0;
// the state carries a page of the files changed last, and one page more each time a list asks (server: FILES_PAGE, AR-03)
let pages = 1, more = 0;
// A customs or agency desk reads the files at the posts its location shows, besides its person's own (server:
// deskPosts), and is told how many open files each post has; a number looked up is found at any post (lookUp).
let posts: string | null = null, counts: Record<string, number> | undefined, read: string[] | "all" | undefined;
const stateUrl = (only?: string[], since?: string) => {
  const q = [...(wanted.size ? [`files=${encodeURIComponent([...wanted].join(","))}`] : []), ...(history ? ["history=1"] : []), ...(only ? [`only=${encodeURIComponent(only.join(","))}`] : []),
    ...(only && since ? [`since=${encodeURIComponent(since)}`] : []), ...(posts ? [`posts=${encodeURIComponent(posts)}`] : []), ...(!only && pages > 1 ? [`pages=${pages}`] : [])];
  return `/api/state${q.length ? `?${q.join("&")}` : ""}`;
};
// a sandbox deployment lists Sila's test bank, as the server does (core/banks.ts)
const took = (r: StateResponse) => { current = r.state; older = r.older ?? 0; more = r.more ?? 0; register = !!r.register; claimSentAt = r.claimSent ?? null; lastWhole = Date.now(); cursor = r.cursor ?? null; counts = r.postCounts; read = r.posts; setEnv({ sandbox: !!r.sandbox, ebl: r.ebl !== false }); };
/** On a request link: its party registers before it acts on the file, as the server decided on the whole file (policy: mustRegister). */
let register = false;
export const linkMustRegister = () => register;
/** On a request link: when the account e-mail its party asked for went, while its link is still to be used. */
let claimSentAt: string | null = null;
export const linkClaimSent = () => claimSentAt;

let ready: Promise<void> | null = null;
let loaded = false;
/** whose slice is loaded: a request link's token, or "" for the signed-in seat */
let loadedFor: string | null = null;
let current: State | null = null;
let events: EventSource | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
/** a refetch under way, a change heard meanwhile, and when the last one started */
let fetching = false, dirty = false, lastFetch = 0;
/** the files changes named since the last fetch, whether one asked for everything, when everything was last read, and
 * the server's moment its lists' changes are asked from */
const pending = new Set<string>();
let pendingAll = false, lastWhole = 0, cursor: string | null = null;
/** the most files fetched again at once (the server's too), and how long a screen goes on changes alone */
const FILES_AT_ONCE = 20, WHOLE_EVERY = 10 * 60_000;
const subs = new Set<() => void>();

export const stateReady = () => loaded;
export const subscribeReady = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export async function refetch() {
  const r = await api<StateResponse>("GET", stateUrl());
  took(r);
  replaceState(r.state);
}

/** What changed, fetched again: the files a change named and what the viewer's lists gained since the last read
 * (merge.ts), or everything when it asks for that, when they are many, or when the screen has gone a while on changes
 * alone. */
async function refetchChanged(r: Refresh) {
  if ("none" in r) return;
  const files = "files" in r ? r.files : [];
  if ("all" in r || !current || !cursor || files.length > FILES_AT_ONCE || Date.now() - lastWhole > WHOLE_EVERY) return refetch();
  try {
    const part = await api<StateResponse>("GET", stateUrl(files, cursor));
    current = mergeFiles(current, part.state, part.only ?? files, part.caps);
    if (part.cursor) cursor = part.cursor;
    replaceState(current);
  } catch { await refetch(); }
}

/** The posts a customs or agency desk shows ("all", or one): their files are read if they aren't. */
export function wantPosts(p: string): Promise<void> {
  if (posts === p) return Promise.resolve();
  posts = p;
  // (what was read already has them, all of them: the officer's own post, where the desk opens; a read cut to a page
  // asks the server for the post's own page: PP-08)
  if (!more && (read === "all" || (p !== "all" && read?.includes(p)))) return Promise.resolve();
  pages = 1;
  return refetch();
}
/** A customs or agency desk's open files at each post, as the server counts them. */
export const postCounts = () => counts;

/** A number looked up on a customs or agency desk: the files carrying it that it may read, wherever they are, asked for. */
export async function lookUp(q: string): Promise<void> {
  const r = await api<{ files: string[] }>("GET", `/api/lookup?q=${encodeURIComponent(q)}`);
  const fresh = r.files.filter((id) => !wanted.has(id) && !current?.shipments.some((s) => s.id === id));
  if (!fresh.length) return;
  for (const id of fresh) wanted.add(id);
  await refetch();
}

/** How many of the viewer's files finished more than 90 days ago and aren't loaded. */
export const olderFiles = () => older;

/** How many of the viewer's files, changed earlier than those loaded, the state doesn't carry yet. */
export const moreFiles = () => more;

/** One page more of the viewer's files, for a list that asks for it. */
export function wantMore(): Promise<void> {
  pages++;
  return refetch();
}

/** The whole history of the viewer's files, for a list that asks for it. */
export function wantHistory(): Promise<void> {
  history = true;
  return refetch();
}

/**
 * The file a page shows, by its address: when the state doesn't carry it (finished long ago), it is asked for. Says
 * whether it is still on its way, so the page doesn't call it missing meanwhile.
 */
export function useFileById(id: string | null | undefined): boolean {
  useSyncExternalStore(subscribeAnswered, () => answeredVersion, () => 0);
  // asked for when it isn't in the state, also when it leaves it while open (cancelled under another's window): the
  // page would otherwise wait for ever on a file it once had
  const here = !!id && !!current && current.shipments.some((x) => x.id === id);
  useEffect(() => {
    if (!id || !current || here || wanted.has(id)) return;
    wanted.add(id);
    void refetch().catch(() => {}).finally(() => { answered.add(id); answeredVersion++; answeredSubs.forEach((f) => f()); });
    // (asked again once the state is in: before it, there is nothing to look in, and the page would wait for ever)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, !!current, here]);
  return !!id && !!current && !here && !answered.has(id);
}
/** the files asked for by address whose answer came back (there or not) */
const answered = new Set<string>();
let answeredVersion = 0;
const answeredSubs = new Set<() => void>();
const subscribeAnswered = (f: () => void) => { answeredSubs.add(f); return () => { answeredSubs.delete(f); }; };

/** A request link has no event stream (it holds no session): its page looks again while it's in view, and on return to it. */
let linkPoll: ReturnType<typeof setInterval> | null = null;
let lookAgain: (() => void) | null = null;
function watchLink() {
  if (linkPoll || typeof document === "undefined") return;
  lookAgain = () => {
    if (document.visibilityState !== "visible" || fetching) return;
    fetching = true;
    void refetch().catch(() => {}).finally(() => { fetching = false; });
  };
  linkPoll = setInterval(lookAgain, 20_000);
  document.addEventListener("visibilitychange", lookAgain);
  window.addEventListener("focus", lookAgain);
}

function listen() {
  if (linkToken()) { watchLink(); return; }
  if (events || typeof EventSource === "undefined") return;
  // a header can't go with an event stream: the desk Sila's admin is viewing goes in the address
  events = new EventSource("/api/events");
  // one refetch at a time, at most one every two seconds, and one more after it when something changed meanwhile: the
  // files the changes named since the last, or everything
  events.addEventListener("changed", (e) => {
    try { const r = JSON.parse((e as MessageEvent).data || "{}") as Partial<{ files: string[]; all: true }>; if (Array.isArray(r.files)) for (const f of r.files) pending.add(f); else pendingAll = true; } catch { pendingAll = true; }
    if (fetching) { dirty = true; return; }
    if (timer) return;
    timer = setTimeout(function again() {
      timer = null; fetching = true; dirty = false; lastFetch = Date.now();
      const r: Refresh = pendingAll ? { all: true } : { files: [...pending] };
      pending.clear(); pendingAll = false;
      void refetchChanged(r).catch(() => {}).finally(() => {
        fetching = false;
        if (dirty) timer = setTimeout(again, Math.max(0, 2000 - (Date.now() - lastFetch)));
      });
    }, Math.max(250, 2000 - (Date.now() - lastFetch)));
  });
  // a dropped connection the browser reconnects by itself; one the server refused (too many open, signed out) stays
  // closed: it is tried again later, more slowly each time, and what changed meanwhile is fetched once it is back
  const mine = events;
  events.onopen = () => { if (retries) { retries = 0; void refetch().catch(() => {}); } };
  events.onerror = () => {
    if (mine.readyState !== EventSource.CLOSED || events !== mine) return;
    events = null;
    retryTimer = setTimeout(() => { retryTimer = null; retries++; listen(); }, Math.min(60_000, 5_000 * 2 ** retries));
  };
}
let retries = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

/** A problem the screen should show (a command the server refused, the connection lost). */
export const reportError = reportProblem;

/** Why the server didn't take a change, said plainly (its codes are for the logs). */
const SAID: Record<string, Bi> = {
  signed_out: { en: "You were signed out. Sign in again and repeat the change.", ru: "Вы вышли из системы. Войдите снова и повторите изменение." },
  second_factor_needed: { en: "Sign in again and repeat the change.", ru: "Войдите снова и повторите изменение." },
  csrf: { en: "This page was open too long. Reload it and repeat the change.", ru: "Эта страница была открыта слишком долго. Перезагрузите ее и повторите изменение." },
  seat_gone: { en: "You no longer work in this company on Sila.", ru: "Вы больше не работаете в этой компании в Sila." },
  no_seat: { en: "You no longer work in this company on Sila.", ru: "Вы больше не работаете в этой компании в Sila." },
  no_seat_chosen: { en: "Choose the company you work in, then repeat the change.", ru: "Выберите компанию, в которой вы работаете, и повторите изменение." },
  no_company: { en: "This company isn't on Sila.", ru: "Этой компании нет в Sila." },
  company_suspended: { en: `Sila has suspended this company. Write to ${CONTACT}.`, ru: `Sila приостановила работу этой компании. Напишите на ${CONTACT}.` },
  not_for_this_workspace: { en: "Your company can't take this step.", ru: "Ваша компания не может выполнить этот шаг." },
  not_from_a_link: { en: "This step is taken signed in to Sila, not from a request link.", ru: "Этот шаг выполняется после входа в Sila, а не по ссылке на запрос." },
  outside_the_link: { en: "This link covers only its own shipment.", ru: "Эта ссылка относится только к своей поставке." },
  register_first: { en: "This shipment's transport document is an electronic bill of lading (eBL): register your company on Sila from this link first.", ru: "Транспортный документ этой поставки — электронный коносамент (eBL): сначала зарегистрируйте свою компанию в Sila по этой ссылке." },
  bank_by_contact: { en: `Sila's team opens a bank's account on Sila. Write to ${CONTACT}.`, ru: `Учетную запись банка в Sila открывает команда Sila. Напишите на ${CONTACT}.` },
  link_not_found: { en: "This link has ended. Ask the sender for a new one.", ru: "Срок действия этой ссылки истек. Попросите отправителя прислать новую." },
  preview_only: { en: "You're signed in to Sila at another company: this page only shows what the party sees.", ru: "Вы вошли в Sila в другой компании: на этой странице показано только то, что видит сторона." },
  image_too_large: { en: "Images up to 25 megapixels. Save it smaller, or as a JPEG.", ru: "Изображения до 25 мегапикселей. Сохраните его меньшего размера или в формате JPEG." },
  too_complex: { en: "This PDF can't be read safely. Save it as a plain PDF (print to PDF) and upload that.", ru: "Этот PDF нельзя безопасно прочитать. Сохраните его как обычный PDF (печать в PDF) и загрузите его." },
  unreadable_pdf: { en: "This PDF doesn't open: it is protected by a password, damaged, or has no pages. Save it as a PDF again (print to PDF) and upload that.", ru: "Этот PDF не открывается: он защищен паролем, поврежден или не содержит страниц. Сохраните его в PDF заново (печать в PDF) и загрузите." },
  upload_budget: { en: `You have uploaded as much as Sila takes in a day. Try again tomorrow, or write to ${CONTACT}.`, ru: `Вы загрузили максимум того, что Sila принимает за день. Попробуйте завтра или напишите на ${CONTACT}.` },
  busy: { en: "Sila is busy for a moment. Try again.", ru: "Sila сейчас занята. Попробуйте еще раз." },
  too_large: { en: "These files are too large together. Send them one by one.", ru: "Эти файлы вместе слишком велики. Отправьте их по одному." },
  link_done: { en: `${linkDoneWords().title.en}: ${linkDoneWords().sub.en.charAt(0).toLowerCase()}${linkDoneWords().sub.en.slice(1)}`, ru: `${ruOf(linkDoneWords().title)}: ${lowerFirstRu(ruOf(linkDoneWords().sub))}` },
  link_closed: { en: "This link no longer works: you are no longer on this shipment, or its exchange space has closed.", ru: "Эта ссылка больше не работает: вы больше не участвуете в этой поставке или ее пространство обмена закрыто." },
  file_cancelled: { en: "This shipment was cancelled.", ru: "Эта поставка отменена." },
  link_withdrawn: { en: "This request was withdrawn: nothing more is needed from you on it.", ru: "Этот запрос отозван: от вас по нему больше ничего не нужно." },
  link_declined: { en: "You declined this request: nothing more is needed from you on it.", ru: "Вы отклонили этот запрос: от вас по нему больше ничего не нужно." },
  link_taken_back: { en: "The company you sent documents for took them back and sends them itself: nothing more is needed from you on this shipment.", ru: "Компания, за которую вы отправляли документы, забрала их и отправляет сама: от вас по этой поставке больше ничего не нужно." },
  signature_required: { en: "Sign this step, then send it.", ru: "Подпишите этот шаг, затем отправьте." },
  too_many_attempts: { en: "Too many tries. Wait a minute and try again.", ru: "Слишком много попыток. Подождите минуту и попробуйте снова." },
  conflict: { en: "Someone changed this at the same time. Look again and repeat the change.", ru: "Кто-то изменил это одновременно с вами. Посмотрите еще раз и повторите изменение." },
  not_found: { en: "What this change is about is no longer there. Reload the page.", ru: "То, к чему относится это изменение, больше не существует. Перезагрузите страницу." },
  unknown_file: { en: "Upload the file again, then send.", ru: "Загрузите файл еще раз, затем отправьте." },
  invalid_arguments: { en: "Something entered isn't in the form Sila expects. Check the fields and try again.", ru: "Введенные данные не в том виде, который ожидает Sila. Проверьте поля и попробуйте снова." },
  unknown_platform: { en: "Sila isn't connected to that platform.", ru: "Sila не подключена к этой платформе." },
  unknown_carrier: { en: "Sila can't reach this eBL's carrier.", ru: "Sila не может связаться с перевозчиком этого eBL." },
};
const said = (e: ApiError): Bi => SAID[e.code] ?? { en: `Sila couldn't save this. Try again, or write to ${CONTACT}.`, ru: `Sila не удалось это сохранить. Попробуйте еще раз или напишите на ${CONTACT}.` };

/**
 * On a request link, an act that speaks for the company needs the code Sila e-mails it, once (policy.ts LINK_SPEAKS):
 * the link's page asks for it (components/sila/link-code.tsx) and the act goes again once it is typed.
 */
let askLinkCode: ((name: CommandName, args: unknown[]) => Promise<boolean>) | null = null;
export const onLinkCode = (f: typeof askLinkCode) => { askLinkCode = f; };

/** the commands on their way to the server, in order */
let queue: Promise<unknown> = Promise.resolve();


/** Fetch the slice, install it as the store's source, and start listening. Again after signing in as someone else. */
export function ensureState(force = false): Promise<void> {
  if (ready && !force && loadedFor === linkToken()) return ready;
  if (loadedFor !== null && loadedFor !== linkToken()) resetLiveState();
  loadedFor = linkToken();
  ready = api<StateResponse>("GET", stateUrl()).then((r) => {
    took(r);
    setTransport({
      initial: () => current!,
      send: (name: CommandName, args: unknown[]) => {
        // a signed act goes with the signature the signer just made for it (taken before anything waits)
        const signature = takeSignature(name);
        // (taken as the screen makes the act, before it waits its turn)
        const key = keyFor(name, args);
        // one at a time, in the order the screen made them: a save and then a send must reach Sila in that order
        const post = () => api<{ result: unknown; changed: boolean; refresh?: Refresh }>("POST", `/api/commands/${name}`, { args, key, ...(signature ? { signature } : {}) });
        const run = async () => {
          try {
            const out = await post().catch(async (e) => {
              if (!(e instanceof ApiError && e.code === "link_code_needed" && askLinkCode && (await askLinkCode(name, args)))) throw e;
              return post();
            });
            // done: what changed is fetched, and a fetch that fails after it (a link the act itself closed, a dropped
            // connection) leaves the act done, never reported as not done
            await refetchChanged(out.refresh ?? { all: true }).catch(() => {});
            return out.result;
          } catch (e) {
            await refetch().catch(() => {});
            reportError(e instanceof ApiError ? e.reason ?? said(e) : { en: "The change didn't reach Sila. Check the connection and try again.", ru: "Изменение не дошло до Sila. Проверьте подключение и попробуйте снова." });
            return undefined;
          }
        };
        const next = queue.then(run, run);
        queue = next.catch(() => undefined);
        return next;
      },
    });
    replaceState(r.state);
    loaded = true;
    subs.forEach((f) => f());
    listen();
  }).catch((e) => { ready = null; throw e; });
  return ready;
}

export function resetLiveState() {
  if (linkPoll) clearInterval(linkPoll);
  if (lookAgain) { document.removeEventListener("visibilitychange", lookAgain); window.removeEventListener("focus", lookAgain); }
  linkPoll = null; lookAgain = null;
  events?.close(); events = null; if (retryTimer) clearTimeout(retryTimer); retryTimer = null; retries = 0; ready = null; loaded = false; current = null; loadedFor = null;
  wanted.clear(); answered.clear(); history = false; older = 0; pages = 1; more = 0; pending.clear(); pendingAll = false; lastWhole = 0; cursor = null; posts = null; counts = undefined; read = undefined;
  subs.forEach((f) => f());
}

/** Upload a file the way a document needs it: Sila keeps it by the SHA-256 of its bytes. */
/** Sent again once, a few seconds later, when Sila is holding as many files as it takes at once. */
async function unlessBusy<T>(send: () => Promise<T>): Promise<T> {
  return send().catch(async (e) => {
    if (!(e instanceof ApiError && e.code === "busy")) throw e;
    await new Promise((ok) => setTimeout(ok, 3000));
    return send();
  });
}

export async function uploadFile(f: File): Promise<{ name: string; size: number; sha256: string; mime: string }> {
  const r = await unlessBusy(() => api<{ sha256: string; size: number; mime: string }>("POST", "/api/blobs", undefined, { raw: f, type: f.type || "application/octet-stream" }));
  return { name: f.name, size: r.size, sha256: r.sha256, mime: r.mime };
}

/**
 * A photo as Sila keeps a page: turned the way the phone held it, at most 2400 pixels on its longer side, as a JPEG
 * (phones send 4000-pixel photos with the turn in a tag a PDF ignores). The photo as chosen where the browser can't draw it,
 * and, `large` only, where it is no larger (a lone photo: the reader takes none over 40 megapixels, RD-14).
 */
async function asPage(f: File, large = false): Promise<File> {
  try {
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
    const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    if (large && k === 1) { bmp.close(); return f; }
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    return out ? new File([out], f.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : f;
  } catch { return f; }
}

/**
 * What the sender chose for a document: one file as it is, or a paper document's pages photographed or scanned one by
 * one (a scanner's page a PDF: RD-16), joined by Sila into one PDF in the order chosen. Gives the file to show beside the
 * form, and how Sila keeps it.
 */
export async function uploadChosen(files: File[]): Promise<{ file: File; up: { name: string; size: number; sha256: string; mime: string } }> {
  // over what Sila takes: said at once, before a slow line spends minutes sending it
  if (files.some((f) => f.size > MAX_UPLOAD)) throw new ApiError(413, "file_too_large");
  if (files.length === 1) { const f = files[0].type.startsWith("image/") ? await asPage(files[0], true) : files[0]; return { file: f, up: await uploadFile(f) }; }
  if (!files.every(joinable)) throw new Error("pages_are_photos");
  // two pages on their way at a time: Sila holds only so many files at once
  const pages: string[] = [];
  let next = 0;
  await Promise.all([0, 1].map(async () => { while (next < files.length) { const i = next++; pages[i] = (await uploadFile(files[i].type === "application/pdf" ? files[i] : await asPage(files[i]))).sha256; } }));
  const r = await unlessBusy(() => api<{ sha256: string; size: number; mime: string }>("POST", "/api/blobs/pages", { pages }));
  const name = `${files.length} pages.pdf`;
  const bytes = await fetch(`/api/blobs/${r.sha256}`, { credentials: "same-origin", headers: readHeaders() }).then((x) => x.blob());
  return { file: new File([bytes], name, { type: "application/pdf" }), up: { name, size: r.size, sha256: r.sha256, mime: r.mime } };
}

/** A combined PDF the sender confirmed the split of: each range of its pages as a file of its own (QA RD-08). */
export async function splitFile(sha256: string, parts: { from: number; to: number }[]): Promise<{ file: File; up: { name: string; size: number; sha256: string; mime: string }; from: number; to: number }[]> {
  const r = await unlessBusy(() => api<{ parts: { sha256: string; size: number; mime: string; from: number; to: number }[] }>("POST", "/api/blobs/split", { sha256, parts: parts.map(({ from, to }) => ({ from, to })) }));
  return Promise.all(r.parts.map(async (x) => {
    const name = `${x.from}-${x.to}.pdf`;
    const bytes = await fetch(`/api/blobs/${x.sha256}`, { credentials: "same-origin", headers: readHeaders() }).then((y) => y.blob());
    return { file: new File([bytes], name, { type: "application/pdf" }), up: { name, size: x.size, sha256: x.sha256, mime: x.mime }, from: x.from, to: x.to };
  }));
}

/** A file Sila joins with others into one document: a photo of a page, or a PDF of some. */
const joinable = (f: File) => f.type.startsWith("image/") || f.type === "application/pdf";
/** What Sila takes in one upload (server/src/routes/api.ts, MAX_UPLOAD). */
const MAX_UPLOAD = 25 * 1024 * 1024;

/** Why Sila refused an upload, from the server's reason (server/src/lib/scan.ts, routes/api.ts): what to do about it. */
const UPLOAD_REFUSED: Record<string, Bi> = {
  file_too_large: { en: "This file is over 25 MB. Scan it at a lower resolution, or save it smaller, and upload that.", ru: "Файл больше 25 МБ. Отсканируйте его с меньшим разрешением или сохраните меньшего размера и загрузите." },
  FST_ERR_CTP_BODY_TOO_LARGE: { en: "This file is over 25 MB. Scan it at a lower resolution, or save it smaller, and upload that.", ru: "Файл больше 25 МБ. Отсканируйте его с меньшим разрешением или сохраните меньшего размера и загрузите." },
  empty_file: { en: "This file is empty. Choose the document again.", ru: "Файл пустой. Выберите документ еще раз." },
  unsupported_file: { en: "Sila takes a PDF, or photos of the pages (PNG, JPEG, TIFF or WebP).", ru: "Sila принимает PDF или фотографии страниц (PNG, JPEG, TIFF или WebP)." },
  // (a file of a kind its sender can make a PDF or a JPEG of: what to do, QA RD-01)
  spreadsheet_file: renderBi(msg("upload.refused.spreadsheet")),
  word_file: renderBi(msg("upload.refused.word")),
  archive_file: renderBi(msg("upload.refused.archive")),
  heic_file: renderBi(msg("upload.refused.heic")),
  xml_file: renderBi(msg("upload.refused.xml")),
  macro_file: renderBi(msg("upload.refused.macro")),
  sheet_not_here: renderBi(msg("upload.refused.sheetNotHere")),
  active_content: { en: "This PDF carries what Sila doesn't take: a script, a file inside it, an action on opening, or protected contents it can't check. Save it as a plain PDF (print to PDF) and upload that.", ru: "Этот PDF содержит то, что Sila не принимает: скрипт, вложенный файл, действие при открытии или защищенное содержимое, которое нельзя проверить. Сохраните его как обычный PDF (печать в PDF) и загрузите." },
  too_complex: { en: "This PDF can't be checked safely (it may be protected). Save it as a plain PDF (print to PDF) and upload that.", ru: "Этот PDF нельзя безопасно проверить (возможно, он защищен). Сохраните его как обычный PDF (печать в PDF) и загрузите." },
  unreadable_pdf: { en: "This PDF doesn't open: it is protected by a password, damaged, or has no pages. Save it as a PDF again (print to PDF) and upload that.", ru: "Этот PDF не открывается: он защищен паролем, поврежден или не содержит страниц. Сохраните его в PDF заново (печать в PDF) и загрузите." },
  image_too_large: { en: "This image is too large to take. Save it as a JPEG, or smaller.", ru: "Изображение слишком велико. Сохраните его в JPEG или меньшего размера." },
  unreadable_image: { en: "A photo can't be read as an image. Take it again, or upload it as it is.", ru: "Фотографию не удается прочитать как изображение. Сделайте ее снова или загрузите как есть." },
  infected: { en: "The antivirus found something in this file, and it wasn't kept.", ru: "Антивирус обнаружил что-то в этом файле, и он не был сохранен." },
  scan_unavailable: { en: "The file can't be checked right now. Try again in a moment.", ru: "Файл сейчас нельзя проверить. Попробуйте через минуту." },
  storage_full: { en: `Sila can't keep more files for now. Try again later, or write to ${CONTACT}.`, ru: `Sila пока не может хранить больше файлов. Попробуйте позже или напишите на ${CONTACT}.` },
  too_large: { en: "The pages come to more than 25 MB together. Take fewer, or smaller, photos.", ru: "Страницы вместе превышают 25 МБ. Сделайте меньше фотографий или уменьшите их." },
};

/** Why what was chosen couldn't be uploaded, said to the sender: the server's reason where it gave one. */
export function uploadTrouble(files: File[], tx: (en: string, ru?: string) => string, e?: unknown) {
  if (e instanceof ApiError) {
    const why = UPLOAD_REFUSED[e.code] ?? SAID[e.code];
    if (why) return tx(why.en, ruOf(why));
  } else if (e instanceof TypeError) return tx("The upload didn't reach Sila. Check the connection and try again.", "Загрузка не дошла до Sila. Проверьте подключение и попробуйте снова.");
  if (files.length > 1 && !files.every(joinable)) return tx("Choose one file, or several PDFs or photos of the pages, to join in the order chosen.", "Выберите один файл или несколько PDF или фотографий страниц, чтобы объединить их в выбранном порядке.");
  return tx("That couldn't be uploaded. Use a PDF or photos (PNG, JPEG, TIFF, WebP) under 25 MB.", "Не удалось загрузить. Используйте PDF или фотографии (PNG, JPEG, TIFF, WebP) до 25 МБ.");
}
