import type { Bi } from "../i18n";

// The fixed words of kyb.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export const KYB_UI = {
  addABankAccount: b("Add a bank account", "أضيفوا حساباً مصرفياً", "Добавить банковский счет"),
  addTheAccount: b("Add the account", "أضيفوا الحساب", "Добавить счет"),
  againstThe: b("against the", "مقابل", "сверено с"),
  anotherFile: b("Another file", "ملف آخر", "Другое досье"),
  anotherSpelling: b(", another spelling", "، بتهجئة أخرى", ", другое написание"),
  bankAndSwiftCode: b("Bank and SWIFT code", "البنك ورمز السويفت", "Банк и код SWIFT"),
  chooseTheFile: b("Choose the file", "اختاروا الملف", "Выберите файл"),
  confirmingThisAccountIsIn: b("Confirming this account is in the company's name", "يؤكد أن هذا الحساب باسم الشركة", "Подтверждение того, что счет открыт на имя компании"),
  hasnTGivenWhatVerifies: b("Hasn't given what verifies it yet", "لم تقدّم ما يوثّقها بعد", "Еще не представила подтверждающих документов"),
  hideTheMatches: b("Hide the matches", "أخفوا التطابقات", "Скрыть совпадения"),
  ibanOrAccountNumber: b("IBAN or account number", "رقم الآيبان أو رقم الحساب", "IBAN или номер счета"),
  letterFromYourBank: b("Letter from your bank", "خطاب من بنككم", "Письмо вашего банка"),
  matched: b("Matched: ", "تطابق: ", "Совпадение: "),
  notMatched: b("Not matched: ", "دون تطابق: ", "Нет совпадения: "),
  notScreenedAgainstTheSanctions: b("Not screened against the sanctions lists yet.", "لم تُفحص مقابل قوائم العقوبات بعد.", "Еще не проверено по санкционным спискам."),
  screened: b("Screened", "فُحص", "Проверено"),
  screenedDaily: b("screened daily", "تُفحص يومياً", "проверка ежедневно"),
  silaChecksTheLetterThe: b("Sila checks the letter. The account is used once it stands, beside any account you gave before.", "تتحقق صلة من الخطاب، ويُستخدم الحساب بعد ثبوته، إلى جانب أي حساب قدّمتموه من قبل.", "Sila проверяет письмо. Счет используется после подтверждения, наряду с ранее указанными вами счетами."),
  silaIsVerifyingIt: b("Sila is verifying it", "تتحقق صلة منها", "Sila проверяет его"),
  suspendedBySila: b("Suspended by Sila", "علّقتها صلة", "Приостановлено Sila"),
  theFileDidnTUpload: b("The file didn't upload. Try again.", "لم يُرفع الملف. حاولوا مرة أخرى.", "Файл не загрузился. Попробуйте снова."),
  theSameWord: b(", the same word", "، الكلمة نفسها", ", то же слово"),
  thisFileSPaymentsGo: b("This file's payments go to", "تُدفع مدفوعات هذا الملف إلى", "Платежи по этому досье поступают на"),
  verifiedBySila: b("Verified by Sila", "وثّقتها صلة", "Проверено Sila"),
} as const;

export const VERIFY_UI = {
  account: b("Account", "الحساب", "Счет"),
  anotherFile: b("Another file", "ملف آخر", "Другое досье"),
  bankAndSwiftCode: b("Bank and SWIFT code", "البنك ورمز السويفت", "Банк и код SWIFT"),
  confirmingTheAccountIsIn: b("Confirming the account is in the company's name", "يؤكد أن الحساب باسم الشركة", "Подтверждение того, что счет открыт на имя компании"),
  ibanOrAccountNumber: b("IBAN or account number", "رقم الآيبان أو رقم الحساب", "IBAN или номер счета"),
  issuedOn: b("Issued on", "تاريخ الإصدار", "Дата выдачи"),
  letterFromYourBank: b("Letter from your bank", "خطاب من بنككم", "Письмо вашего банка"),
  nameAsOnTheExtract: b("Name, as on the extract", "الاسم كما في المستخرج", "Наименование, как в выписке"),
  registrationNumber: b("Registration number", "رقم التسجيل", "Регистрационный номер"),
  registry: b("Registry", "السجل", "Реестр"),
  registryThatKeepsIt: b("Registry that keeps it", "الجهة التي تحفظ السجل", "Реестр, в котором она зарегистрирована"),
  signsForIt: b("Signs for it", "المفوض بالتوقيع", "Подписывает от ее имени"),
  title: b("Title", "المنصب", "Должность"),
  whoSignsForTheCompany: b("Who signs for the company", "المفوض بالتوقيع عن الشركة", "Кто подписывает от имени компании"),
  yourRegistryExtract: b("Your registry extract", "مستخرج السجل التجاري", "Выписка из реестра"),
} as const;
