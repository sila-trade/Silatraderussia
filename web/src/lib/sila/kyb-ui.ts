import type { Bi } from "../i18n";

// The fixed words of kyb.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ar: string): Bi => ({ en, ar });

export const KYB_UI = {
  addABankAccount: b("Add a bank account", "أضيفوا حساباً مصرفياً"),
  addTheAccount: b("Add the account", "أضيفوا الحساب"),
  againstThe: b("against the", "مقابل"),
  anotherFile: b("Another file", "ملف آخر"),
  anotherSpelling: b(", another spelling", "، بتهجئة أخرى"),
  bankAndSwiftCode: b("Bank and SWIFT code", "البنك ورمز السويفت"),
  chooseTheFile: b("Choose the file", "اختاروا الملف"),
  confirmingThisAccountIsIn: b("Confirming this account is in the company's name", "يؤكد أن هذا الحساب باسم الشركة"),
  hasnTGivenWhatVerifies: b("Hasn't given what verifies it yet", "لم تقدّم ما يوثّقها بعد"),
  hideTheMatches: b("Hide the matches", "أخفوا التطابقات"),
  ibanOrAccountNumber: b("IBAN or account number", "رقم الآيبان أو رقم الحساب"),
  letterFromYourBank: b("Letter from your bank", "خطاب من بنككم"),
  matched: b("Matched: ", "تطابق: "),
  notMatched: b("Not matched: ", "دون تطابق: "),
  notScreenedAgainstTheSanctions: b("Not screened against the sanctions lists yet.", "لم تُفحص مقابل قوائم العقوبات بعد."),
  screened: b("Screened", "فُحص"),
  screenedDaily: b("screened daily", "تُفحص يومياً"),
  silaChecksTheLetterThe: b("Sila checks the letter. The account is used once it stands, beside any account you gave before.", "تتحقق صلة من الخطاب، ويُستخدم الحساب بعد ثبوته، إلى جانب أي حساب قدّمتموه من قبل."),
  silaIsVerifyingIt: b("Sila is verifying it", "تتحقق صلة منها"),
  suspendedBySila: b("Suspended by Sila", "علّقتها صلة"),
  theFileDidnTUpload: b("The file didn't upload. Try again.", "لم يُرفع الملف. حاولوا مرة أخرى."),
  theSameWord: b(", the same word", "، الكلمة نفسها"),
  thisFileSPaymentsGo: b("This file's payments go to", "تُدفع مدفوعات هذا الملف إلى"),
  verifiedBySila: b("Verified by Sila", "وثّقتها صلة"),
} as const;

export const VERIFY_UI = {
  account: b("Account", "الحساب"),
  anotherFile: b("Another file", "ملف آخر"),
  bankAndSwiftCode: b("Bank and SWIFT code", "البنك ورمز السويفت"),
  confirmingTheAccountIsIn: b("Confirming the account is in the company's name", "يؤكد أن الحساب باسم الشركة"),
  ibanOrAccountNumber: b("IBAN or account number", "رقم الآيبان أو رقم الحساب"),
  issuedOn: b("Issued on", "تاريخ الإصدار"),
  letterFromYourBank: b("Letter from your bank", "خطاب من بنككم"),
  nameAsOnTheExtract: b("Name, as on the extract", "الاسم كما في المستخرج"),
  registrationNumber: b("Registration number", "رقم التسجيل"),
  registry: b("Registry", "السجل"),
  registryThatKeepsIt: b("Registry that keeps it", "الجهة التي تحفظ السجل"),
  signsForIt: b("Signs for it", "المفوض بالتوقيع"),
  title: b("Title", "المنصب"),
  whoSignsForTheCompany: b("Who signs for the company", "المفوض بالتوقيع عن الشركة"),
  yourRegistryExtract: b("Your registry extract", "مستخرج السجل التجاري"),
} as const;
