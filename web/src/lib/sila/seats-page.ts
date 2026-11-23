import { ruOf } from "../i18n";
import type { Bi } from "../i18n";
import { POSTS } from "./catalog";
import { PARTY, type PartyRole } from "./parties";
import type { Ws } from "./types";

// Where a signed-in person chooses to work (app/workspaces/page.tsx Seats), as data: each company it works for as a
// card, the regulators folded beside the companies, and the invitations waiting. The page lays the cards out and opens
// the one chosen, and decides nothing.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

type SeatIn = { person: string; name: Bi; orgName: Bi; ws: Ws; role?: PartyRole | null; post: string | null };

// what each seat's company is: in the trade workspace its own role (an importer, a supplier, a forwarder, a line, a
// ship agent, a bank), else the workspace
const KIND: Record<Ws, Bi> = { trade: b("Trading company", "شركة تجارية", "Торговая компания"), broker: b("Customs brokerage", "مكتب تخليص جمركي", "Таможенный представитель"), customs: b("Customs", "الجمارك", "Таможня"), agency: b("Government agency", "جهة حكومية", "Государственный орган"), admin: b("Sila", "صلة", "Sila") };
// customs and the agencies: one folder beside the companies, so a list of twenty regulators doesn't bury them
const regulator = (x: SeatIn) => x.ws === "customs" || x.ws === "agency";

const seatCard = (x: SeatIn, current: string | null, invited: boolean) => {
  const kind = x.ws === "trade" && x.role ? PARTY[x.role].name : KIND[x.ws];
  const post = x.post ? POSTS[x.post]?.name ?? b(x.post, x.post) : undefined;
  return {
    data: { person: x.person, ws: x.ws, invited, here: current === x.person },
    title: x.orgName,
    // what the company is, the post, and who the person is there (what the company is goes where its name says it
    // already: Sila's own seat is "Sila", D492)
    line: b([kind.en === x.orgName.en ? undefined : kind.en, post?.en, x.name.en].filter(Boolean).join(" · "), [kind.ar === x.orgName.ar ? undefined : kind.ar, post?.ar, x.name.ar].filter(Boolean).join(" · "), [ruOf(kind) === ruOf(x.orgName) ? undefined : ruOf(kind), post?.en, ruOf(x.name)].filter(Boolean).join(" · ")),
    act: invited ? b("Accept the invitation and open", "قبول الدعوة والفتح", "Принять приглашение и открыть") : b("Open", "فتح", "Открыть"),
    failed: invited ? b("This invitation is no longer valid. Ask for a new one.", "لم تعد هذه الدعوة صالحة. اطلب دعوة جديدة.", "Это приглашение больше недействительно. Запросите новое.") : b("It didn't open. Try again.", "تعذّر الفتح. حاول مرة أخرى.", "Не удалось открыть. Попробуйте снова."),
  };
};
export type SeatCard = ReturnType<typeof seatCard>;

/** The page for one person: `seats` the companies it works for, `current` the seat it is in, `invitations` waiting. */
export function seatsPage(seats: SeatIn[], current: string | null, invitations: SeatIn[] = []) {
  // the regulators fold away only beside companies; an account that is only regulators lists them
  const regulators = seats.filter(regulator);
  const fold = regulators.length > 0 && regulators.length < seats.length;
  return {
    title: b("Choose where to work", "اختاروا الجهة", "Выберите, где работать"),
    companies: (fold ? seats.filter((x) => !regulator(x)) : seats).map((x) => seatCard(x, current, false)),
    regulators: fold ? {
      data: { here: regulators.some((x) => x.person === current) },
      title: b("Regulators", "الجهات الرقابية", "Регуляторы"), count: regulators.length,
      line: b("Customs and the government agencies", "الجمارك والجهات الحكومية", "Таможня и государственные органы"),
      cards: regulators.map((x) => seatCard(x, current, false)),
    } : undefined,
    // an account that works for no company yet, and has no invitation, registers one
    none: !seats.length && !invitations.length ? b("Your account isn't part of a company yet. ", "حسابكم ليس مرتبطاً بأي شركة بعد. ", "Ваша учетная запись пока не входит в компанию. ") : undefined,
    invitations: invitations.length ? { title: b("Invitations waiting for you", "دعوات بانتظاركم", "Ожидающие вас приглашения"), count: invitations.length, cards: invitations.map((x) => seatCard(x, current, true)) } : undefined,
  };
}
export type SeatsPage = ReturnType<typeof seatsPage>;
