import type { Bi } from "../i18n";

// The few words every page uses the same way, whatever it shows (a page model's form, a dialog): said once here so a
// screen writes none of its own (the owner's consolidation plan, step 2: a screen holds no text but its fields' labels).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export const UI = {
  cancel: b("Cancel", "إلغاء", "Отмена"),
  view: b("View", "عرض"),
  open: b("Open", "فتح", "Открыть"),
  openIt: b("Open it", "افتحوه"),
  choose: b("Choose", "اختاروا"),
  update: b("Update", "حدّثوا"),
  withdraw: b("Withdraw", "اسحبوا الطلب"),
  declineIt: b("Decline it", "اعتذروا عنه"),
  yourName: b("Your name", "اسمكم"),
  company: b("Company", "الشركة"),
  email: b("E-mail", "البريد"),
  itsEmail: b("Its e-mail", "بريدها الإلكتروني"),
  country: b("Country", "الدولة", "Страна"),
  signIn: b("Sign in", "تسجيل الدخول", "Войти"),
} as const;

/** A standing appointment of a broker, said the same on every screen that shows or signs one: what it covers, and that a
 * shipment needs no signing of its own (the owner, 7 November; Y1-a). */
export const APPOINTMENT = {
  covers: b("Covers", "يغطّي"),
  everyShipment: b("Every shipment you give it, until either of you ends the appointment", "كل شحنة تسلّمونها إليه، حتى ينهي أحد الطرفين التفويض"),
  coveredNote: b("Your broker: your appointment covers this shipment, nothing to sign. The shipment goes to it once it accepts", "مخلّصكم: يغطّي تفويضكم هذه الشحنة دون توقيع. وتُسلَّم إليه عند قبوله"),
} as const;
