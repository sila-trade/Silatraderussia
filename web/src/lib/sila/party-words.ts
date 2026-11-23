import { msg, renderBi } from "./msg";
import type { Bi } from "../i18n";
import type { Shipment } from "./types";
import { VESSEL_VOYAGE } from "./mode-words";
import { CONTACT } from "./home";
import { billIssuedOnce, billStage, draftBill } from "./bills";

// The fixed words of a party's page on a file (party-screen.tsx and its forms), said here once: the screen holds none of
// its own (the owner's consolidation plan, step 2). What depends on the file is a function of it.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export const PARTY_UI = {
  // a link that opens no file: why, and what follows
  fail: {
    suspended: b("Your company's account is suspended", "حساب شركتكم معلّق", "Учетная запись вашей компании приостановлена"),
    suspendedSub: renderBi(msg("partyWords.PARTY_UI.1", { cONTACT: { code: `${CONTACT}` } })),
    cancelled: b("This shipment was cancelled", "أُلغيت هذه الشحنة", "Эта поставка отменена"),
    cancelledSub: b("Nothing more is needed from you for it.", "لا شيء مطلوب منكم بعد الآن لهذه الشحنة.", "От вас по ней больше ничего не требуется."),
    closed: b("This link no longer works", "لم يعد هذا الرابط يعمل", "Эта ссылка больше не работает"),
    closedSub: b("You are no longer on this shipment, or its exchange space has closed.", "لم تعودوا طرفاً في هذه الشحنة، أو أُغلقت مساحة التبادل.", "Вы больше не участвуете в этой поставке, или ее пространство обмена закрыто."),
    invalid: b("This link is not valid", "هذا الرابط غير صالح", "Эта ссылка недействительна"),
    invalidSub: b("It may have expired or already been used.", "ربما انتهت صلاحيته أو استُخدم.", "Возможно, срок ее действия истек или она уже использована."),
    spaceClosed: b("This space is closed", "هذه المساحة مغلقة", "Это пространство закрыто"),
  },
  // working from an account instead of a link
  account: {
    checkEmail: b("Check your e-mail", "تحققوا من بريدكم", "Проверьте почту"),
    sentAgain: b("Sent again.", "أُرسل مرة أخرى.", "Отправлено повторно."),
    sendAgain: b("Send the e-mail again", "أرسلوا البريد مرة أخرى", "Отправить письмо повторно"),
    setUp: b("Your Sila account is set up", "حسابكم في صلة جاهز", "Ваша учетная запись Sila создана"),
    create: b("Create my account", "إنشاء حسابي", "Создать учетную запись"),
    register: b("Register", "سجّلوا", "Зарегистрироваться"),
  },
  newVersion: b("New version", "إصدار جديد", "Новая версия"),
  dates: {
    shipped: b("Shipped", "الشحن", "Отгружено"), ships: b("Ships", "الشحن", "Отгрузка"), newShip: b("New ship date", "موعد الشحن الجديد", "Новая дата отгрузки"),
    arrived: b("Arrived", "الوصول", "Прибыло"), arrives: b("Arrives", "الوصول", "Прибытие"), newArrival: b("New arrival date", "موعد الوصول الجديد", "Новая дата прибытия"),
  },
  originals: {
    courier: b("Courier", "شركة البريد", "Курьерская служба"), tracking: b("Tracking number", "رقم التتبع", "Номер отслеживания"), truck: b("Truck or consignment note (optional)", "الشاحنة أو إشعار الشحن (اختياري)", "Грузовик или транспортная накладная (необязательно)"),
    record: b("Record sending them", "سجّلوا الإرسال", "Отметить отправку"), recordTelex: b("Record the telex release", "سجّلوا الإفراج البرقي", "Записать телекс-релиз"), telex: b("Released by telex", "إفراج برقي", "Освобожден телексом"),
  },
  draft: {
    whatChange: b("What should change", "ما الذي يجب تعديله", "Что нужно изменить"), send: b("Send to the issuer", "أرسلوا إلى المُصدِر", "Отправить эмитенту"),
    approve: b("Approve the draft", "اعتمدوا المسودة", "Утвердить проект"), ask: b("Ask for a change", "اطلبوا تعديلاً", "Запросить изменение"),
  },
  whoSends: {
    who: b("Who sends it?", "من يرسله؟", "Кто отправляет?"), forwarder: b("Your forwarder", "وكيل شحنكم", "Ваш экспедитор"), yourselves: b("Or upload it yourselves.", "أو ارفعوه بأنفسكم.", "Или загрузите сами."),
    fwdName: b("Forwarder's company name", "اسم شركة وكيل الشحن", "Наименование компании-экспедитора"),
  },
  ebl: {
    view: b("View the eBL", "اعرضوا سند الشحن", "Открыть электронный коносамент"), number: b("eBL", "سند الشحن", "eBL"), vessel: VESSEL_VOYAGE, containers: b("Containers", "الحاويات", "Контейнеры"),
    packages: b("Packages · gross weight", "الطرود · الوزن القائم", "Места · вес брутто"), consignee: b("Consignee", "المرسل إليه", "Грузополучатель"), deliverTo: b("Deliver to", "التسليم إلى", "Выдать"),
  },
  sheet: { mustShow: b("It must show", "يجب أن يتضمن", "Должен содержать"), whoIssues: b("Who issues it", "من يصدره", "Кто выдает"), where: b("Where", "أين", "Где") },
} as const;

/** The issuer's way into the eBL, and where it stands: started, with the shipper, approved, or being amended. */
export function blActionWords(s: Pick<Shipment, "bl">): { checking?: Bi; label: Bi } {
  const state = billStage(s);
  if (state === "checking") return { checking: b("With the shipper to check", "لدى الشاحن للمراجعة", "На проверке у грузоотправителя"), label: b("", "") };
  return {
    label: !draftBill(s) ? b("Issue the eBL in Sila", "أصدروا سند الشحن الإلكتروني في صلة", "Выдать электронный коносамент в Sila")
      : billIssuedOnce(s) ? (state === "changes" ? b("Make the change", "أجروا التعديل", "Внести изменение") : b("Amend it", "عدّلوها", "Изменить"))
      : state === "approved" ? b("Issue it", "أصدروها", "Выпустить") : state === "changes" ? b("Make the change", "أجروا التعديل", "Внести изменение") : b("Continue", "تابعوا", "Продолжить"),
  };
}

export const HAND_OVER_UI = {
  allOfThemAndAny: b("All of them, and any asked of you later", "كلها، وما يُطلب منكم لاحقاً", "Все, а также запрошенные у вас позже"),
  anotherForwarderOrAgent: b("Another forwarder or agent", "وكيل شحن أو وكيل آخر", "Другой экспедитор или агент"),
  companyName: b("Company name", "اسم الشركة", "Наименование компании"),
  handThemOver: b("Hand them over", "سلّموها", "Передать"),
  itSendsThemForYou: b("It sends them for you, as you give them to it. They stay your documents. You can take them back.", "ترسلها عنكم كما تسلّمونها إليها، وتبقى مستنداتكم. ويمكنكم استعادتها.", "Он отправляет их за вас по мере того, как вы их передаете. Документы остаются вашими. Вы можете забрать их обратно."),
  letItSendThem: b("Let it send them", "دعوها ترسلها", "Разрешить ему отправлять"),
  onlySome: b("Only some", "بعضها فقط", "Только некоторые"),
  takeThemBack: b("Take them back", "استعيدوها", "Забрать обратно"),
  to: b("To", "إلى", "Кому"),
  toWhichCompany: b("To which company", "إلى أي شركة", "Какой компании"),
} as const;
