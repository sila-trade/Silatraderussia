import type { Bi } from "../i18n";

// The fixed words of kyb.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ru?: string): Bi => ({ en, ru });

export const KYB_UI = {
  toAddABankAccount: b("To add a bank account for your invoices, ", "Чтобы добавить банковский счет для оплаты инвойсов, "),
  signInToYourAccount: b("sign in to your account", "войдите в свою учетную запись"),
  addABankAccount: b("Add a bank account", "Добавить банковский счет"),
  addTheAccount: b("Add the account", "Добавить счет"),
  anotherFile: b("Another file", "Другой файл"),
  anotherSpelling: b(", another spelling", ", другое написание"),
  bankAndSwiftCode: b("Bank and SWIFT code", "Банк и код SWIFT"),
  chooseTheFile: b("Choose the file", "Выбрать файл"),
  confirmingThisAccountIsIn: b("Confirming this account is in the company's name", "Подтверждение того, что счет открыт на имя компании"),
  hasnTGivenWhatVerifies: b("Hasn't given what verifies it yet", "Подтверждающие документы еще не представлены"),
  hideTheMatches: b("Hide the matches", "Скрыть совпадения"),
  ibanOrAccountNumber: b("IBAN or account number", "IBAN или номер счета"),
  letterFromYourBank: b("Letter from your bank", "Письмо вашего банка"),
  matched: b("Matched: ", "Совпадение: "),
  notMatched: b("Not matched: ", "Нет совпадения: "),
  notScreenedAgainstTheSanctions: b("Not screened against the sanctions lists yet.", "Проверка по санкционным спискам еще не проводилась."),
  screenedDaily: b("screened daily", "ежедневная проверка по санкционным спискам"),
  silaChecksTheLetterThe: b("Sila checks the letter. The account is used once it stands, beside any account you gave before.", "Sila проверит письмо. После подтверждения счет будет использоваться наряду с ранее указанными вами счетами."),
  silaIsVerifyingIt: b("Sila is verifying it", "На проверке в Sila"),
  suspendedBySila: b("Suspended by Sila", "Доступ приостановлен Sila"),
  theSameWord: b(", the same word", ", то же слово"),
  thisFileSPaymentsGo: b("This file's payments go to", "Платежи по этому досье поступают на"),
  verifiedBySila: b("Verified by Sila", "Проверка Sila пройдена"),
} as const;

export const VERIFY_UI = {
  verifyYourCompany: b("Verify your company", "Пройдите проверку компании"),
  reviewAndSign: b("Review and sign", "Проверить и подписать"),
  theExtractYouGave: b("The extract you gave", "Представленная вами выписка"),
  chooseTheFile: b("Choose the file", "Выбрать файл"),
  useAnExampleDocument: b("Use an example document", "Использовать пример документа"),
  extractOverSixMonths: b("This extract was issued more than six months ago: give a recent one.", "Выписка выдана более шести месяцев назад: представьте актуальную."),
  accountInvoicesPaidTo: b("The account your invoices are paid to (optional)", "Счет для оплаты ваших инвойсов (необязательно)"),
  theBanksLetterYouGave: b("The bank's letter you gave", "Представленное вами письмо банка"),
  account: b("Account", "Счет"),
  anotherFile: b("Another file", "Другой файл"),
  bankAndSwiftCode: b("Bank and SWIFT code", "Банк и код SWIFT"),
  confirmingTheAccountIsIn: b("Confirming the account is in the company's name", "Подтверждение того, что счет открыт на имя компании"),
  ibanOrAccountNumber: b("IBAN or account number", "IBAN или номер счета"),
  issuedOn: b("Issued on", "Дата выдачи"),
  letterFromYourBank: b("Letter from your bank", "Письмо вашего банка"),
  // what "Review and sign" waits for, named in "Still needed: …" (bits.tsx StillNeeded)
  needExtract: b("the registry extract", "выписка из реестра"),
  needRegistrationNumber: b("the registration number", "регистрационный номер"),
  needRegistry: b("the registry that keeps it", "реестр, в котором зарегистрирована компания"),
  needSignatory: b("the name of who signs, as on the extract", "наименование подписанта, как в выписке"),
  nameAsOnTheExtract: b("Name, as on the extract", "Наименование, как в выписке"),
  registrationNumber: b("Registration number", "Регистрационный номер"),
  registry: b("Registry", "Реестр"),
  registryThatKeepsIt: b("Registry that keeps it", "Реестр, в котором зарегистрирована компания"),
  signsForIt: b("Signs for it", "Подписывает от имени компании"),
  title: b("Title", "Должность"),
  whoSignsForTheCompany: b("Who signs for the company", "Лицо, подписывающее документы от имени компании"),
  yourRegistryExtract: b("Your registry extract", "Выписка из реестра"),
} as const;
