import type { Bi } from "../i18n";

// The few words every page uses the same way, whatever it shows (a page model's form, a dialog): said once here so a
// screen writes none of its own (the owner's consolidation plan, step 2: a screen holds no text but its fields' labels).

const b = (en: string, ru?: string): Bi => ({ en, ru });

export const UI = {
  cancel: b("Cancel", "Отмена"),
  view: b("View", "Открыть"),
  open: b("Open", "Открыть"),
  openIt: b("Open it", "Открыть"),
  choose: b("Choose", "Выбрать"),
  update: b("Update", "Обновить"),
  withdraw: b("Withdraw", "Отозвать"),
  declineIt: b("Decline it", "Отклонить"),
  yourName: b("Your name", "Ваше имя"),
  needYourName: b("your name", "ваше имя"),
  company: b("Company", "Компания"),
  email: b("E-mail", "Эл. почта"),
  itsEmail: b("Its e-mail", "Адрес электронной почты"),
  country: b("Country", "Страна"),
  signIn: b("Sign in", "Войти"),
} as const;

/** A standing appointment of a broker, said the same on every screen that shows or signs one: what it covers, and that a
 * shipment needs no signing of its own (the owner, 7 November; Y1-a). */
export const APPOINTMENT = {
  covers: b("Covers", "Распространяется на"),
  everyShipment: b("Every shipment you give it, until either of you ends the appointment", "Все поставки, которые вы ему поручите, пока одна из сторон не прекратит назначение"),
  coveredNote: b("Your broker: your appointment covers this shipment, nothing to sign. The shipment goes to it once it accepts", "Ваш таможенный представитель: действующее назначение распространяется на эту поставку, подписывать ничего не нужно. Поставка перейдет к нему, когда он ее примет"),
} as const;
