import { msg, renderBi } from "./msg";
import type { Bi } from "../i18n";
import type { Shipment } from "./types";
import { VESSEL_VOYAGE } from "./mode-words";
import { CONTACT } from "./home";
import { billIssuedOnce, billStage, draftBill } from "./bills";

// The fixed words of a party's page on a file (party-screen.tsx and its forms), said here once: the screen holds none of
// its own (the owner's consolidation plan, step 2). What depends on the file is a function of it.

const b = (en: string, ru?: string): Bi => ({ en, ru });

export const PARTY_UI = {
  // a link that opens no file: why, and what follows
  fail: {
    suspended: b("Your company's account is suspended", "Учетная запись вашей компании приостановлена"),
    suspendedSub: renderBi(msg("partyWords.PARTY_UI.1", { cONTACT: { code: `${CONTACT}` } })),
    cancelled: b("This shipment was cancelled", "Эта поставка отменена"),
    cancelledSub: b("Nothing more is needed from you for it.", "От вас по ней больше ничего не требуется."),
    closed: b("This link no longer works", "Эта ссылка больше не работает"),
    closedSub: b("You are no longer on this shipment, or its exchange space has closed.", "Вы больше не участвуете в этой поставке, или обмен документами по ней завершен."),
    invalid: b("This link is not valid", "Эта ссылка недействительна"),
    invalidSub: b("It may have expired, already been used, or the importer may have deleted the file.", "Возможно, срок ее действия истек, она уже использована или импортер удалил досье."),
    spaceClosed: b("This space is closed", "Обмен документами по поставке завершен"),
  },
  // working from an account instead of a link
  account: {
    checkEmail: b("Check your e-mail", "Проверьте почту"),
    sentAgain: b("Sent again.", "Отправлено повторно."),
    sendAgain: b("Send the e-mail again", "Отправить письмо повторно"),
    setUp: b("Your Sila account is set up", "Ваша учетная запись Sila создана"),
    create: b("Create my account", "Создать учетную запись"),
    register: b("Register", "Зарегистрироваться"),
  },
  newVersion: b("New version", "Новая версия"),
  dates: {
    shipped: b("Shipped", "Отгружено"), ships: b("Ships", "Отгрузка"), newShip: b("New ship date", "Новая дата отгрузки"),
    arrived: b("Arrived", "Прибыло"), arrives: b("Arrives", "Прибытие"), newArrival: b("New arrival date", "Новая дата прибытия"),
  },
  originals: {
    courier: b("Courier", "Курьерская служба"), tracking: b("Tracking number", "Номер отслеживания"), truck: b("Truck or consignment note (optional)", "Госномер автомобиля или номер накладной (необязательно)"),
    record: b("Record sending them", "Отметить отправку"), recordTelex: b("Record the telex release", "Отметить телекс-релиз"), telex: b("Released by telex", "Оформлен телекс-релиз"),
  },
  draft: {
    whatChange: b("What should change", "Что нужно изменить"), send: b("Send to the issuer", "Направить перевозчику"),
    approve: b("Approve the draft", "Согласовать проект"), ask: b("Ask for a change", "Запросить изменение"),
  },
  whoSends: {
    who: b("Who sends it?", "Кто направит документ?"), forwarder: b("Your forwarder", "Ваш экспедитор"), yourselves: b("Or upload it yourselves.", "Или загрузите сами."),
    fwdName: b("Forwarder's company name", "Наименование компании-экспедитора"),
  },
  ebl: {
    view: b("View the eBL", "Открыть электронный коносамент"), number: b("eBL", "eBL"), vessel: VESSEL_VOYAGE, containers: b("Containers", "Контейнеры"),
    packages: b("Packages · gross weight", "Места · вес брутто"), consignee: b("Consignee", "Грузополучатель"), deliverTo: b("Deliver to", "Кому выдать груз"),
  },
  sheet: { mustShow: b("It must show", "Должен содержать"), whoIssues: b("Who issues it", "Кто выдает"), where: b("Where", "Где") },
} as const;

/** The issuer's way into the eBL, and where it stands: started, with the shipper, approved, or being amended. */
export function blActionWords(s: Pick<Shipment, "bl">): { checking?: Bi; label: Bi } {
  const state = billStage(s);
  if (state === "checking") return { checking: b("With the shipper to check", "На проверке у грузоотправителя"), label: b("") };
  return {
    label: !draftBill(s) ? b("Issue the eBL in Sila", "Выдать электронный коносамент в Sila")
      : billIssuedOnce(s) ? (state === "changes" ? b("Make the change", "Внести изменение") : b("Amend it", "Изменить"))
      : state === "approved" ? b("Issue it", "Выдать") : state === "changes" ? b("Make the change", "Внести изменение") : b("Continue", "Продолжить"),
  };
}

export const HAND_OVER_UI = {
  allOfThemAndAny: b("All of them, and any asked of you later", "Все, а также запрошенные у вас позже"),
  anotherForwarderOrAgent: b("Another forwarder or agent", "Другой экспедитор или агент"),
  companyName: b("Company name", "Наименование компании"),
  handThemOver: b("Hand them over", "Передать"),
  itSendsThemForYou: b("It sends them for you, as you give them to it. They stay your documents. You can take them back.", "Он направляет их от вашего имени по мере того, как вы их передаете. Документы остаются вашими, вы можете забрать их обратно."),
  letItSendThem: b("Let it send them", "Разрешить ему направлять документы"),
  onlySome: b("Only some", "Только некоторые"),
  takeThemBack: b("Take them back", "Забрать обратно"),
  to: b("To", "Кому"),
  toWhichCompany: b("To which company", "Компания-получатель"),
} as const;
