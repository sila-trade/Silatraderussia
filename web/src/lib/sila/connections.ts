import type { Bi } from "../i18n";

const b = (en: string, ar: string): Bi => ({ en, ar });

// The sources Sila should be fed by that it can't read yet, each with what it would give and what connecting it takes
// (an agreement with the body that keeps it, or a subscription). What it already reads is on the server's status
// (ops/status.ts); this is the list worked down to make Sila industrial. Kuwait's registers have no public lookup.
// The full list, with who to ask, cost and status: docs/build/DATA-NEEDS.md.

export type Pending = { name: Bi; gives: Bi; needs: Bi };

export const PENDING: Pending[] = [
  { name: b("Commercial registry (Ministry of Commerce and Industry)", "السجل التجاري (وزارة التجارة والصناعة)"),
    gives: b("A Kuwaiti company's registration, activities, partners and signatories, confirmed at the source", "تسجيل الشركة الكويتية وأنشطتها وشركاؤها والمفوضون بالتوقيع، مؤكَّدة من المصدر"),
    needs: b("A data agreement with the ministry: its registry has no public lookup", "اتفاقية بيانات مع الوزارة: لا يتيح السجل استعلاماً عاماً") },
  { name: b("Kuwait Mobile ID (PACI)", "هويتي (الهيئة العامة للمعلومات المدنية)"),
    gives: b("The identity of whoever signs for a company, confirmed by their civil ID, and signing with it", "هوية من يوقّع عن الشركة مؤكدة ببطاقته المدنية، والتوقيع بها"),
    needs: b("Integration credentials from PACI, or a licensed provider already connected", "بيانات ربط من الهيئة، أو مزوّد مرخّص متصل بها") },
  { name: b("Customs e-services (General Administration of Customs)", "الخدمات الإلكترونية للجمارك (الإدارة العامة للجمارك)"),
    gives: b("Licensed customs brokers, importer codes, and each declaration's status from the customs system", "المخلّصون المرخّصون، ورموز المستوردين، وحالة كل بيان من النظام الجمركي"),
    needs: b("An agreement with customs", "اتفاقية مع الجمارك") },
  { name: b("Chamber of Commerce and Industry (KCCI)", "غرفة تجارة وصناعة الكويت"),
    gives: b("Membership and authenticated signatures of Kuwaiti companies", "العضوية والتواقيع المصدّقة للشركات الكويتية"),
    needs: b("An agreement with the chamber", "اتفاقية مع الغرفة") },
  { name: b("Kuwait's national terrorism list (Ministry of Foreign Affairs)", "القائمة الوطنية للإرهاب (وزارة الخارجية)"),
    gives: b("The names Kuwait lists under Security Council Resolution 1373, screened with the UN, EU, US and UK lists", "الأسماء المدرجة كويتياً بموجب قرار مجلس الأمن 1373، تُفحص مع قوائم الأمم المتحدة والاتحاد الأوروبي والولايات المتحدة والمملكة المتحدة"),
    needs: b("A list in a stable published form; until then, entered from the committee's circulars", "قائمة منشورة بصيغة ثابتة؛ وحتى ذلك تُدخل من تعاميم اللجنة") },
  { name: b("Approved conformity bodies and laboratories (PAI, PAFN)", "جهات المطابقة والمختبرات المعتمدة (الهيئة العامة للصناعة، هيئة الغذاء)"),
    gives: b("Which inspection bodies, certificates and laboratories each agency accepts, kept current", "جهات الفحص والشهادات والمختبرات التي تقبلها كل جهة، محدّثة"),
    needs: b("The agencies' published lists, or an agreement for their data", "القوائم المنشورة لدى الجهات، أو اتفاقية لبياناتها") },
  { name: b("Company registries abroad", "سجلات الشركات في الخارج"),
    gives: b("A foreign supplier's registration number looked up at its country's registry (Saudi Arabia's Wathq, Qatar's Ministry of Commerce and Industry, the UK's Companies House), and refused at once when the registry doesn't hold it", "البحث عن رقم تسجيل المورد الأجنبي لدى سجل بلده (منصة واثق في السعودية، وزارة التجارة والصناعة في قطر، دار الشركات في المملكة المتحدة)، ورفضه فوراً إذا لم يكن في السجل"),
    needs: b("A subscription to each registry's service, or to a company-data provider covering the suppliers' countries", "اشتراك في خدمة كل سجل، أو لدى مزوّد بيانات شركات يغطي بلدان الموردين") },
  { name: b("OpenSanctions: sanctions, politically exposed people and ownership", "OpenSanctions: العقوبات والأشخاص المعرّضون سياسياً والملكية"),
    gives: b("More lists and spellings than the public lists Sila reads, politically exposed people with relatives and close associates, and companies a listed party controls; screened name by name: the company, who signs for it, and the account holder on its invoices", "قوائم وتهجئات أكثر من القوائم العامة التي تقرؤها صلة، والأشخاص المعرّضون سياسياً مع أقاربهم والمقرّبين منهم، والشركات التي يسيطر عليها طرف مدرج؛ يُفحص كل اسم على حدة: الشركة، ومن يوقّع عنها، وصاحب الحساب في فواتيرها"),
    needs: b("Pay per query (about €0.10 each), or a data licence to run it on Sila's own servers", "الدفع لكل استعلام (نحو 0.10 يورو)، أو ترخيص بيانات لتشغيله على خوادم صلة") },
  { name: b("Dun & Bradstreet (D-U-N-S)", "دن آند برادستريت (D-U-N-S)"),
    gives: b("A foreign supplier matched to one company record by its name, address, registration and tax number, in most countries, with its payment record", "مطابقة المورد الأجنبي مع سجل شركة واحد باسمه وعنوانه ورقم تسجيله ورقمه الضريبي، في معظم البلدان، مع سجل مدفوعاته"),
    needs: b("A subscription", "اشتراك") },
  { name: b("Account ownership with the banks", "ملكية الحسابات لدى البنوك"),
    gives: b("That the account on a supplier's invoices is the supplier's own, confirmed by its bank", "أن الحساب في فواتير المورد ملك المورد، مؤكداً من بنكه"),
    needs: b("Bank partnerships, or a payment network's account confirmation service", "شراكات مع البنوك، أو خدمة تأكيد الحسابات لدى شبكة مدفوعات") },
  { name: b("Animal disease outbreaks (WOAH)", "تفشي أمراض الحيوان (المنظمة العالمية لصحة الحيوان)"),
    gives: b("The outbreaks a country notifies to the World Organisation for Animal Health (avian influenza, foot-and-mouth disease and its other listed diseases), shown to Sila's admin as an early signal against the open files with animal goods from that country; a ban counts only once PAAF issues it", "حالات التفشي التي يبلغ بها بلدٌ المنظمةَ العالمية لصحة الحيوان (إنفلونزا الطيور والحمى القلاعية وسائر الأمراض المدرجة لديها)، تُعرض على مشرف صلة إنذاراً مبكراً مقابل الملفات المفتوحة التي فيها منتجات حيوانية من ذلك البلد؛ ولا يُعتد بالحظر إلا حين تصدره الهيئة العامة لشئون الزراعة والثروة السمكية"),
    needs: b("A feed from WAHIS, the organisation's information system (its public site has no documented data feed), or its agreement to reuse the notifications", "تغذية من نظام المعلومات لدى المنظمة (WAHIS)، إذ لا يتيح موقعه العام تغذية بيانات موثقة، أو موافقتها على إعادة استخدام الإخطارات") },
  { name: b("Where the goods are (carriers and vessels)", "أين البضاعة (الناقلون والسفن)"),
    gives: b("Sailings, arrivals and container events from the carriers, so dates move by themselves", "الإبحار والوصول وأحداث الحاويات من الناقلين، فتتحرك المواعيد وحدها"),
    needs: b("The carriers' track-and-trace connections, or a vessel-position subscription", "روابط التتبع لدى الناقلين، أو اشتراك في مواقع السفن") },
];
