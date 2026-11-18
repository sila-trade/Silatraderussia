import type { Bi } from "./i18n";
import type { LegalDoc } from "./legal";
import { EBL_RULEBOOK_VERSION } from "./sila/parties";

// Sila's eBL Rulebook: the terms every company that issues, holds, receives or surrenders an eBL on Sila accepts, by
// the signature of someone authorised to sign for it, before its first act on an eBL (the owner, 3 November). It follows
// the clauses of CargoX's special terms for its eBL (research/corpus/extra_legal/cargox_special_terms_2.0.txt) in their
// order and wording, adapted to how Sila works: the carrier side issues, every holder is a company Sila verified, title
// passes as research/26 sets out, and the bill's own terms stay the carrier's. Read by /ebl-rulebook/ and by the step
// that asks for it. In the text, [label](href) is a link and {email} is Sila's contact address.

const b = (en: string, ar: string): Bi => ({ en, ar });

/** The version a company accepts; a new one is accepted again before the company's next act on an eBL. */
export { EBL_RULEBOOK_VERSION };

export const EBL_RULEBOOK: LegalDoc = {
  title: b("eBL Rulebook", "قواعد سند الشحن الإلكتروني"),
  effective: b(`Version ${EBL_RULEBOOK_VERSION} · 3 November 2026`, `الإصدار ${EBL_RULEBOOK_VERSION} · 3 نوفمبر 2026`),
  clauses: true,
  sections: [
    {
      title: b("Definitions", "التعريفات"),
      blocks: [
        { dl: [
          [b("Sila", "صلة"), b("The operator of the Services, as identified in the [General terms and conditions](/terms/).", "مشغّل الخدمات، كما تعرّفه [الشروط والأحكام العامة](/terms/).")],
          [b("Services", "الخدمات"), b("The Services as defined in the GT&C, and in particular the issue, holding, transfer, amendment, surrender and switch to paper of eBLs, and their transfer to and from other platforms.", "الخدمات كما تعرّفها الشروط العامة، وعلى الأخص إصدار سندات الشحن الإلكترونية وحيازتها ونقلها وتعديلها وتسليمها وتحويلها إلى سندات ورقية، ونقلها من المنصات الأخرى وإليها.")],
          [b("Electronic bill of lading, eBL", "سند الشحن الإلكتروني"), b("A bill of lading issued, signed and existing in electronic form only, and transmitted electronically, using the Services, unless and until it is switched to paper. It contains the terms and conditions chosen by its Issuer. Any representation of the eBL, whether displayed on a screen or printed, is merely a copy and serves as a human-readable version.", "سند شحن يُصدر ويُوقَّع ولا يوجد إلا في شكل إلكتروني، ويُنقل إلكترونياً، باستخدام الخدمات، ما لم يُحوَّل إلى سند ورقي وإلى أن يُحوَّل. ويتضمن الشروط والأحكام التي يختارها مُصدِره. وأي عرض لسند الشحن الإلكتروني، على الشاشة أو مطبوعاً، ليس إلا نسخة تُقرأ، وليس أصلاً.")],
          [b("Electronic record", "السجل الإلكتروني"), b("Information generated, communicated, received or stored by electronic means, including, where appropriate, all information logically associated with or otherwise linked together so as to become part of the record, whether generated contemporaneously or not. Electronic records include electronic transferable records where the requirements of article 10 of the UNCITRAL Model Law on Electronic Transferable Records (MLETR) are met.", "معلومات تُنشأ أو تُرسل أو تُستلم أو تُخزَّن بوسائل إلكترونية، بما في ذلك، عند الاقتضاء، كل المعلومات المرتبطة بها منطقياً أو الموصولة بها على نحو يجعلها جزءاً من السجل، سواء أُنشئت في الوقت نفسه أم لا. وتشمل السجلات الإلكترونية السجلات الإلكترونية القابلة للتحويل متى استوفت متطلبات المادة 10 من قانون الأونسيترال النموذجي بشأن السجلات الإلكترونية القابلة للتحويل.")],
          [b("Exclusive control", "السيطرة الحصرية"), b("The ability to use, transfer or otherwise dispose of an eBL or any other electronic record. See also Possession.", "القدرة على استعمال سند الشحن الإلكتروني أو أي سجل إلكتروني آخر أو نقله أو التصرف فيه على أي وجه. وانظر أيضاً الحيازة.")],
          [b("Possession", "الحيازة"), b("The state of being able to exercise exclusive control of an eBL, as the equivalent of possession of a paper bill of lading. In the Services, the User the register shows as an eBL's holder has possession of it.", "القدرة على ممارسة السيطرة الحصرية على سند الشحن الإلكتروني، بما يعادل حيازة سند الشحن الورقي. وفي الخدمات، يحوز سند الشحن الإلكتروني المستخدمُ الذي يُظهره السجل حاملاً له.")],
          [b("Holder", "الحامل"), b("The User in possession of an eBL, as the register shows it.", "المستخدم الحائز لسند الشحن الإلكتروني كما يُظهره السجل.")],
          [b("Issuer", "المُصدِر"), b("The User that issues an eBL using the Services: the carrier, or the carrier's agent signing for it, or a freight forwarder or non-vessel operating common carrier issuing its own bill of lading as carrier.", "المستخدم الذي يُصدر سند الشحن الإلكتروني باستخدام الخدمات: الناقل، أو وكيله الموقّع عنه، أو وكيل الشحن أو الناقل غير المشغّل للسفن الذي يُصدر سند شحنه بصفته ناقلاً.")],
          [b("Subsequent User", "المستخدم اللاحق"), b("A shipper, holder, endorsee, pledgee, bank, consignee or ship agent that, having accepted this Rulebook, has become the holder of an eBL or receives its surrender, or is the carrier.", "الشاحن أو الحامل أو المظهَّر إليه أو المرتهن أو البنك أو المرسل إليه أو الوكيل الملاحي الذي قبل هذه القواعد فأصبح حاملاً لسند الشحن الإلكتروني أو يتسلّمه لاستلام البضاعة، أو الناقل.")],
          [b("User", "المستخدم"), b("The Issuer and each and every Subsequent User from time to time. A User is an organisation, and acts through the persons it authorises in the Services.", "المُصدِر وكل مستخدم لاحق في أي وقت. والمستخدم جهة، تتصرف من خلال الأشخاص الذين تفوّضهم في الخدمات.")],
          [b("Hand-over", "التسليم"), b("The transfer of possession of an eBL made out to the order of a named party to that party, without endorsement.", "نقل حيازة سند الشحن الإلكتروني الصادر لأمر طرف مسمّى إلى ذلك الطرف، دون تظهير.")],
          [b("Endorsement", "التظهير"), b("Where, under the law applicable to an eBL, it is possible to transfer the eBL by endorsement, this is a reliable method of transfer. In the Services every endorsement names its endorsee; the Services make no blank endorsements.", "متى أجاز القانون المنطبق على سند الشحن الإلكتروني نقله بالتظهير، كان التظهير طريقة موثوقة لنقله. وفي الخدمات يسمّي كل تظهير المظهَّر إليه، ولا تُجري الخدمات تظهيراً على بياض.")],
          [b("Straight eBL", "سند الشحن الإلكتروني الاسمي"), b("An eBL made out to a named consignee, or marked not negotiable. It passes only to the consignee it names, and is not endorsed.", "سند شحن إلكتروني صادر باسم مرسل إليه مسمّى، أو مؤشَّر عليه بعدم قابليته للتداول. ولا ينتقل إلا إلى المرسل إليه المسمّى فيه، ولا يُظهَّر.")],
          [b("Transfer", "النقل"), b("The passing of possession of an eBL from its holder to another User: by hand-over, by endorsement, by its return under clause 8.5 or, for a straight eBL, to the consignee it names.", "انتقال حيازة سند الشحن الإلكتروني من حامله إلى مستخدم آخر: بالتسليم أو بالتظهير أو بإعادته وفق البند 8.5، أو، في سند الشحن الاسمي، إلى المرسل إليه المسمّى فيه.")],
          [b("Surrender for delivery", "التسليم لاستلام البضاعة"), b("The holder's return of an eBL to the carrier, or to the carrier's ship agent at the port of discharge, against delivery of the goods.", "إعادة الحامل سند الشحن الإلكتروني إلى الناقل، أو إلى وكيله الملاحي في ميناء التفريغ، مقابل تسليم البضاعة.")],
          [b("Register", "السجل"), b("Sila's record of each eBL: who holds it, and every act on it, by whom and when.", "سجل صلة لكل سند شحن إلكتروني: من يحوزه، وكل إجراء اتُّخذ فيه، ومن اتخذه ومتى.")],
          [b("Electronic signature", "التوقيع الإلكتروني"), b("The signature that a person authorised by a User gives in the Services to take an act on an eBL, recorded by Sila with its evidence: the person, the User, the act, the eBL and the time.", "التوقيع الذي يضعه شخص مفوَّض من المستخدم في الخدمات لاتخاذ إجراء في سند الشحن الإلكتروني، وتسجّله صلة مع دليله: الشخص والمستخدم والإجراء والسند والوقت.")],
          [b("Other platform", "منصة أخرى"), b("Another electronic bill of lading platform with which Sila exchanges eBLs under the published interoperability standards of the Digital Container Shipping Association (DCSA).", "منصة أخرى لسندات الشحن الإلكترونية تتبادل معها صلة السندات وفق معايير التوافق المنشورة لرابطة الشحن الرقمي بالحاويات (DCSA).")],
          [b("GT&C", "الشروط العامة"), b("Sila's [General terms and conditions](/terms/). In case of any conflict between the GT&C and this Rulebook, this Rulebook prevails.", "[الشروط والأحكام العامة](/terms/) لصلة. وعند أي تعارض بين الشروط العامة وهذه القواعد، تُقدَّم هذه القواعد.")],
        ] },
      ],
    },
    {
      title: b("Agreement", "الاتفاق"),
      blocks: [
        { p: b("All Services relating to eBLs may only be used on the basis that the GT&C and this Rulebook apply, to the exclusion of any other terms and conditions.", "لا يجوز استخدام أي من الخدمات المتعلقة بسندات الشحن الإلكترونية إلا على أساس سريان الشروط العامة وهذه القواعد، دون أي شروط وأحكام أخرى.") },
        { p: b("A User accepts this Rulebook before its first act on an eBL (issuing, handing over, endorsing, returning or surrendering it). The person authorised to sign for the User who takes that act can read the Rulebook in the Services, and the electronic signature of the act accepts it for the User. Sila records who signed, for which User, when, and which version.", "يقبل المستخدم هذه القواعد قبل أول إجراء له في سند شحن إلكتروني (إصداره أو تسليمه أو تظهيره أو إعادته أو تسليمه لاستلام البضاعة). ويستطيع الشخص المفوَّض بالتوقيع عن المستخدم الذي يتخذ ذلك الإجراء قراءة القواعد في الخدمات، ويقبلها التوقيع الإلكتروني على الإجراء عن المستخدم. وتسجّل صلة من وقّع، وعن أي مستخدم، ومتى، وأي إصدار.") },
        { p: b("An eBL may pass to a User that has not yet accepted this Rulebook. That User holds it subject to this Rulebook from its receipt, and accepts the Rulebook before it acts on the eBL.", "يجوز أن ينتقل سند الشحن الإلكتروني إلى مستخدم لم يقبل هذه القواعد بعد، فيحوزه خاضعاً لها من وقت تسلّمه، ويقبلها قبل أن يتخذ أي إجراء فيه.") },
        { p: b("This Rulebook constitutes an agreement between the Users, and between each User and Sila, acting on its own behalf and on behalf of all other Users from time to time.", "تشكّل هذه القواعد اتفاقاً بين المستخدمين، وبين كل مستخدم وصلة التي تتصرف أصالة عن نفسها ونيابة عن جميع المستخدمين الآخرين في أي وقت.") },
        { p: b("The Users agree to deal with each other electronically in respect of eBLs, as the law on electronic transactions allows them to agree (in Kuwait, Law No. 20 of 2014, Articles 4 and 5), and that this Rulebook governs the effect of those dealings between them.", "يتفق المستخدمون على التعامل فيما بينهم إلكترونياً في شأن سندات الشحن الإلكترونية، كما يجيز لهم قانون المعاملات الإلكترونية الاتفاق عليه (في الكويت، القانون رقم 20 لسنة 2014، المادتان 4 و5)، وعلى أن تحكم هذه القواعد أثر هذا التعامل فيما بينهم.") },
        { p: b("Sila does not undertake or accept any responsibility or liability for the performance of any obligation or duty owed by one User to any other User under this Rulebook or otherwise. Sila is not a party to any contract of carriage.", "لا تتعهد صلة بأداء أي التزام أو واجب على مستخدم تجاه مستخدم آخر بموجب هذه القواعد أو غيرها، ولا تقبل أي مسؤولية عنه. وصلة ليست طرفاً في أي عقد نقل.") },
      ],
    },
    {
      title: b("Sila's licence", "ترخيص صلة"),
      blocks: [
        { p: b("Sila grants each User a licence to use the Services in accordance with this Rulebook. The licence is limited, non-exclusive and revocable, and Sila may revoke it at any time without having to give a reason.", "تمنح صلة كل مستخدم ترخيصاً باستخدام الخدمات وفق هذه القواعد. والترخيص محدود وغير حصري وقابل للإلغاء، ويجوز لصلة إلغاؤه في أي وقت دون أن تُلزَم ببيان السبب.") },
        { p: b("If the licence is revoked, any eBL that would otherwise be affected by the revocation may still be processed through to switch to paper or to surrender for delivery.", "إذا أُلغي الترخيص، يجوز مع ذلك المضي في أي سند شحن إلكتروني يتأثر بالإلغاء حتى تحويله إلى سند ورقي أو تسليمه لاستلام البضاعة.") },
      ],
    },
    {
      title: b("Limitations on use", "قيود الاستخدام"),
      blocks: [
        { p: b("Any use of the Services or of an eBL that is contrary to their purpose is prohibited.", "يُحظر أي استخدام للخدمات أو لسند الشحن الإلكتروني يخالف الغرض منهما.") },
        { p: b("A User may not decompile, reverse engineer, disassemble, rent, lease, loan, sell, sublicense or create derivative works from the Services.", "لا يجوز للمستخدم تفكيك الخدمات أو إجراء هندسة عكسية عليها أو تأجيرها أو إعارتها أو بيعها أو الترخيص بها من الباطن أو إنشاء أعمال مشتقة منها.") },
      ],
    },
    {
      title: b("Registration and verification", "التسجيل والتوثيق"),
      blocks: [
        { p: b("Use of eBLs requires each User to register an account in the Services. Users agree to give Sila accurate and complete registration information, and to inform Sila of any change to it.", "يتطلب استخدام سندات الشحن الإلكترونية أن يسجّل كل مستخدم حساباً في الخدمات. ويوافق المستخدمون على تزويد صلة ببيانات تسجيل دقيقة وكاملة، وإبلاغها بأي تغيير فيها.") },
        { p: b("An eBL may only be issued to, held by and transferred between Users that Sila has verified. Sila verifies each organisation from the papers its role requires (for example, its commercial registration, the authority of those who sign for it and, for a carrier, its terms of carriage) or, for a bank, a shipping line or a ship agent that Sila's team onboards directly, when it opens its account. Sila may verify again at any time.", "لا يجوز إصدار سند الشحن الإلكتروني ولا حيازته ولا نقله إلا بين مستخدمين وثّقتهم صلة. وتوثّق صلة كل جهة من الأوراق التي يتطلبها دورها (كسجلها التجاري، وتفويض من يوقّعون عنها، وشروط النقل لدى الناقل)، أو، في البنك أو الخط الملاحي أو الوكيل الملاحي الذي ينضم عن طريق فريق صلة مباشرة، عند فتح حسابه. ويجوز لصلة إعادة التوثيق في أي وقت.") },
        { p: b("Sila's verification establishes who an organisation is and who may sign for it. It does not establish the organisation's standing, solvency or performance. It remains the duty of each User to satisfy itself about the organisations with which it transacts, and Sila accepts no liability in this regard.", "يثبت توثيق صلة هوية الجهة ومن يحق له التوقيع عنها، ولا يثبت مكانتها أو ملاءتها أو حسن أدائها. ويبقى على كل مستخدم أن يتحقق بنفسه من الجهات التي يتعامل معها، ولا تقبل صلة أي مسؤولية في ذلك.") },
        { p: b("Sila may suspend a User, including on a match with a sanctions list that Sila's reviewer has confirmed. While a User is suspended, no eBL may be issued to it or pass to or from it; an eBL it holds may still be switched to paper or surrendered for delivery, as the law allows.", "يجوز لصلة تعليق المستخدم، ومن ذلك عند تطابق مع قائمة عقوبات أكّده مراجع صلة. وطوال التعليق لا يجوز إصدار سند شحن إلكتروني إليه ولا نقله منه أو إليه، ويجوز مع ذلك تحويل السند الذي يحوزه إلى سند ورقي أو تسليمه لاستلام البضاعة، في الحدود التي يجيزها القانون.") },
      ],
    },
    {
      title: b("Fees", "الرسوم"),
      blocks: [
        { p: b("In consideration of the fees agreed, if any (GT&C, Fees), Sila makes the Services available to the Issuer to issue its eBL, and to Subsequent Users to receive, hold, pledge, transfer and surrender the eBL.", "مقابل الرسوم المتفق عليها، إن وُجدت (الشروط العامة، الرسوم)، تتيح صلة الخدمات للمُصدِر لإصدار سند شحنه الإلكتروني، وللمستخدمين اللاحقين لتسلّم السند وحيازته ورهنه ونقله وتسليمه لاستلام البضاعة.") },
      ],
    },
    {
      title: b("Right to issue the bill of lading, and transfer of possession", "الحق في إصدار سند الشحن، ونقل الحيازة"),
      blocks: [
        { p: b("Some jurisdictions require particular legal acts, permits or other conditions for the issue or circulation of bills of lading. Sila does not check whether the Issuer has a right to issue or circulate bills of lading. It is the Issuer's duty to provide everything its jurisdiction requires to issue and circulate bills of lading.", "تشترط بعض الولايات القضائية تصرفات قانونية أو تراخيص أو شروطاً أخرى لإصدار سندات الشحن أو تداولها. ولا تتحقق صلة من حق المُصدِر في إصدار سندات الشحن أو تداولها، وعلى المُصدِر أن يستوفي كل ما تشترطه ولايته القضائية لإصدار سندات الشحن وتداولها.") },
        { p: b("Sila has no liability or responsibility for ensuring any User's compliance with any requirements under the law applicable to an eBL, including any requirements for the bill of lading to qualify as a valid eBL. By this Rulebook Sila does not purport to give legal advice relating to English law, or otherwise, concerning eBLs.", "لا تتحمل صلة أي مسؤولية عن ضمان التزام أي مستخدم بأي متطلبات في القانون المنطبق على سند الشحن الإلكتروني، بما فيها متطلبات اعتبار سند الشحن سنداً إلكترونياً صحيحاً. ولا تقصد صلة بهذه القواعد تقديم أي استشارة قانونية في شأن سندات الشحن الإلكترونية، وفق القانون الإنجليزي أو غيره.") },
        { p: b("It is a condition of the use of the Services that no paper bill of lading is issued for the same goods at the same time as the eBL, and that a paper bill of lading will only come into being, if at all, in the circumstances set out in clause 12 (Switch to paper).", "يُشترط لاستخدام الخدمات ألا يُصدر سند شحن ورقي عن البضاعة ذاتها في الوقت ذاته مع سند الشحن الإلكتروني، وألا ينشأ سند شحن ورقي، إن نشأ، إلا في الأحوال المبيّنة في البند 12 (التحويل إلى سند ورقي).") },
        { p: b("Sila is not responsible for the content of an eBL or of any other electronic record created or sent through the Services.", "لا تتحمل صلة مسؤولية مضمون سند الشحن الإلكتروني أو أي سجل إلكتروني آخر يُنشأ أو يُرسل عبر الخدمات.") },
        { p: b("The carrier, whether it is the Issuer or a Subsequent User, irrevocably appoints Sila as its agent for the purpose of acknowledging that the carrier holds the goods to the order of the shipper or of any transferee of the eBL.", "يعيّن الناقل، سواء كان المُصدِر أو مستخدماً لاحقاً، صلةَ وكيلةً عنه تعييناً غير قابل للرجوع فيه، لغرض الإقرار بأن الناقل يحوز البضاعة لأمر الشاحن أو لأمر أي منقول إليه سند الشحن الإلكتروني.") },
        { p: b("The transfer of constructive possession of the goods after the issue of an eBL is effected by the transfer of the eBL, such that the carrier acknowledges that it holds the goods described in the eBL to the order of the transferee, subject to any further requirements under the applicable law.", "يتم نقل الحيازة الحكمية للبضاعة بعد إصدار سند الشحن الإلكتروني بنقل السند، بحيث يُقر الناقل بأنه يحوز البضاعة الموصوفة فيه لأمر المنقول إليه، مع مراعاة أي متطلبات أخرى في القانون المنطبق.") },
        { p: b("If any transferee refuses to accept the novation of the contract of carriage in accordance with clause 9, the carrier thereupon ceases to hold the goods to the order of that transferee, and constructive possession of the goods remains with the immediately preceding transferee or, if none, with the shipper.", "إذا رفض أي منقول إليه قبول التجديد في عقد النقل وفق البند 9، كفّ الناقل عندئذ عن حيازة البضاعة لأمره، وبقيت الحيازة الحكمية للبضاعة للمنقول إليه السابق مباشرة، أو للشاحن إن لم يوجد.") },
        { p: b("Only one User may have possession and exclusive control of an eBL at any one time. Sila uses its register, in which each act is signed by an identified person for a verified User, as a reliable method (a) to establish exclusive control over the eBL and (b) to identify the User in control.", "لا يجوز أن يحوز سند الشحن الإلكتروني وأن يسيطر عليه سيطرة حصرية إلا مستخدم واحد في الوقت الواحد. وتستخدم صلة سجلها، الذي يوقّع فيه كل إجراءٍ شخصٌ معروفة هويته عن مستخدم موثَّق، طريقةً موثوقة (أ) لإثبات السيطرة الحصرية على السند و(ب) لتحديد المستخدم المسيطر عليه.") },
      ],
    },
    {
      title: b("How an eBL passes from holder to holder", "كيف ينتقل سند الشحن الإلكتروني من حامل إلى حامل"),
      blocks: [
        { p: b("The Issuer issues every eBL, a straight eBL included, to the shipper, which is its first holder.", "يُصدر المُصدِر كل سند شحن إلكتروني، بما فيه السند الاسمي، إلى الشاحن، فيكون حامله الأول.") },
        { p: b("An eBL made out to the order of a named party is handed over to that party without endorsement. From that party on, each holder passes it by endorsement to a named endorsee.", "يُسلَّم سند الشحن الإلكتروني الصادر لأمر طرف مسمّى إلى ذلك الطرف دون تظهير. ومن ذلك الطرف فصاعداً، ينقله كل حامل بالتظهير إلى مظهَّر إليه مسمّى.") },
        { p: b("A straight eBL passes, without endorsement, only to the consignee it names.", "لا ينتقل سند الشحن الإلكتروني الاسمي إلا إلى المرسل إليه المسمّى فيه، ودون تظهير.") },
        { p: b("The Services offer the holder the next party on the eBL's path, which follows the eBL's form and how the goods are paid for: under a documentary credit, the nominated bank, the issuing bank and then the applicant; under a documentary collection, the remitting bank, the collecting bank and then the drawee; otherwise, the buyer. A holder may pass the eBL to a later party on the path at its own risk, but never to the buyer ahead of a bank to whose order the goods are consigned.", "تعرض الخدمات على الحامل الطرف التالي في مسار السند، وهو يتبع شكل السند وطريقة دفع ثمن البضاعة: في الاعتماد المستندي، البنك المسمّى ثم البنك المُصدِر ثم طالب فتح الاعتماد؛ وفي التحصيل المستندي، البنك المرسِل ثم البنك المحصِّل ثم المسحوب عليه؛ وفي غيرهما، المشتري. ويجوز للحامل نقل السند إلى طرف لاحق في المسار على مسؤوليته، ولا يجوز له أبداً نقله إلى المشتري قبل بنك أُرسلت البضاعة لأمره.") },
        { p: b("A bank passes an eBL on, or returns it, under its own reference: honouring, releasing or refusing is the bank's decision, taken in its own system, and Sila records it. A bank that refuses documents under a credit returns the eBL to the User that presented them (UCP 600, Article 16); under a collection, the eBL is returned when the collection is unpaid or unaccepted (URC 522, Article 26). A return passes possession as an endorsement does.", "ينقل البنك سند الشحن الإلكتروني أو يعيده بمرجعه الخاص: فالوفاء أو الإفراج أو الرفض قرار البنك يتخذه في نظامه، وتسجّله صلة. والبنك الذي يرفض المستندات في الاعتماد يعيد السند إلى المستخدم الذي قدّمها (UCP 600، المادة 16)، وفي التحصيل يُعاد السند عند عدم الدفع أو عدم القبول (URC 522، المادة 26). وتنقل الإعادة الحيازة كما ينقلها التظهير.") },
        { p: b("The holder may transfer an eBL to a party on an other platform, or surrender it there, as clause 16 provides.", "يجوز للحامل نقل سند الشحن الإلكتروني إلى طرف على منصة أخرى، أو تسليمه هناك، وفق البند 16.") },
      ],
    },
    {
      title: b("Novation of the contract of carriage", "التجديد في عقد النقل"),
      blocks: [
        { p: b("The Issuer and each and every Subsequent User irrevocably appoint Sila as their agent for the sole and limited purpose of effecting the novations referred to in clause 9.2.", "يعيّن المُصدِر وكل مستخدم لاحق صلةَ وكيلةً عنهم، تعييناً غير قابل للرجوع فيه، لغرض وحيد ومحدد هو إجراء التجديد المشار إليه في البند 9.2.") },
        { p: b("It is expressly agreed between the Issuer and Sila, as agent for each and every Subsequent User, that each and every Subsequent User, upon accepting this Rulebook and becoming a transferee of the eBL, thereupon becomes a party to the eBL by novation, the eBL evidencing the contract of carriage between the Issuer and the Subsequent Users. Subject to any further requirements under the law applicable to the eBL, for which Sila is not liable, the Issuer and each Subsequent User accept, firstly, that the electronic signature on the eBL has precisely the same force and effect as a manuscript or printed signature on a paper bill of lading and, secondly, that the eBL has precisely the same status and attributes as a paper bill of lading, so that the transfer of title and the transfer of rights and liabilities operate in precisely the same manner as if the eBL were a paper bill of lading. All Users undertake not to deny these effects.", "يُتفق صراحة بين المُصدِر وصلة، بصفتها وكيلة عن كل مستخدم لاحق، على أن كل مستخدم لاحق يصبح، بقبوله هذه القواعد وصيرورته منقولاً إليه سند الشحن الإلكتروني، طرفاً في السند بطريق التجديد، ويكون السند دليلاً على عقد النقل بين المُصدِر والمستخدمين اللاحقين. ومع مراعاة أي متطلبات أخرى في القانون المنطبق على السند، لا تُسأل عنها صلة، يقبل المُصدِر وكل مستخدم لاحق، أولاً، أن للتوقيع الإلكتروني على السند القوة والأثر ذاتهما للتوقيع الخطي أو المطبوع على سند الشحن الورقي، وثانياً، أن للسند المركز والخصائص ذاتها لسند الشحن الورقي، بحيث يتم نقل الملكية ونقل الحقوق والالتزامات على النحو ذاته تماماً كما لو كان السند سند شحن ورقياً. ويتعهد جميع المستخدمين بعدم إنكار هذه الآثار.") },
        { p: b("Further, subject to any further requirements under the law applicable to the eBL, any third party transacting on the basis of the eBL likewise recognises and accepts that the transfer of title and the transfer of the parties' rights and liabilities operate in precisely the same manner as if the eBL were a paper bill of lading.", "وكذلك، مع مراعاة أي متطلبات أخرى في القانون المنطبق على السند، يُقر كل طرف ثالث يتعامل على أساس سند الشحن الإلكتروني ويقبل أن نقل الملكية ونقل حقوق الأطراف والتزاماتهم يتمان على النحو ذاته تماماً كما لو كان السند سند شحن ورقياً.") },
        { p: b("Notwithstanding the foregoing, a bank that takes possession of the eBL as pledgee, or in the course of a documentary credit or a documentary collection, does not thereby become a party to the eBL by novation unless it takes steps to make a claim under the eBL.", "استثناءً مما سبق، لا يصبح البنك الذي يحوز سند الشحن الإلكتروني بصفته مرتهناً، أو في سياق اعتماد مستندي أو تحصيل مستندي، طرفاً في السند بطريق التجديد ما لم يتخذ خطوات للمطالبة بموجب السند.") },
      ],
    },
    {
      title: b("The eBL: status, rights and liabilities, content and signature", "سند الشحن الإلكتروني: مركزه والحقوق والالتزامات ومضمونه وتوقيعه"),
      blocks: [
        { p: b("The eBL has the same status and attributes as a paper bill of lading. All Users undertake not to deny these effects. For that reason, and in accordance with clauses 7 and 9, the Issuer and each and every Subsequent User may sue and be sued in precisely the same manner as if the eBL were a paper bill of lading.", "لسند الشحن الإلكتروني المركز والخصائص ذاتها لسند الشحن الورقي، ويتعهد جميع المستخدمين بعدم إنكار هذه الآثار. ولذلك، ووفقاً للبندين 7 و9، يجوز للمُصدِر ولكل مستخدم لاحق أن يقاضي وأن يُقاضى على النحو ذاته تماماً كما لو كان السند سند شحن ورقياً.") },
        { p: b("To the extent that this is not recognised in any jurisdiction, the holder may call for a switch to paper (clause 12), and the Issuer must switch the eBL to paper at the request of any Subsequent User for the purpose of any process relating to the contract of carriage evidenced by the eBL.", "في الحدود التي لا يُعترف فيها بذلك في أي ولاية قضائية، يجوز للحامل طلب التحويل إلى سند ورقي (البند 12)، وعلى المُصدِر تحويل السند إلى سند ورقي بطلب أي مستخدم لاحق لأغراض أي إجراء يتعلق بعقد النقل الذي يثبته السند.") },
        { p: b("The rights of any User, the shipper included, under the eBL are extinguished once the eBL has been transferred to a Subsequent User. The shipper may still be liable under the eBL after its transfer, but the liability of any other User under the eBL is extinguished upon its transfer. Where the shipper is also the charterer under a charterparty for the carriage of the goods, it is the charterparty rather than the eBL that evidences the contract of carriage between them; as soon as a Subsequent User other than that shipper has taken possession of the eBL, the eBL evidences the contract of carriage.", "تنقضي حقوق أي مستخدم، بمن فيه الشاحن، بموجب سند الشحن الإلكتروني بمجرد نقل السند إلى مستخدم لاحق. ويجوز أن يبقى الشاحن مسؤولاً بموجب السند بعد نقله، أما مسؤولية أي مستخدم آخر بموجبه فتنقضي بنقله. وإذا كان الشاحن هو أيضاً المستأجر بموجب مشارطة إيجار لنقل البضاعة، كانت مشارطة الإيجار لا السند هي الدليل على عقد النقل بينهما؛ وبمجرد أن يحوز السند مستخدم لاحق غير ذلك الشاحن، يصبح السند هو الدليل على عقد النقل.") },
        { p: b("The content of an eBL is created by its Issuer. Sila cannot change an issued eBL. The only one accountable for the content of the eBL is its Issuer.", "يُنشئ المُصدِر مضمون سند الشحن الإلكتروني، ولا تستطيع صلة تغيير سند صادر. والمسؤول وحده عن مضمون السند هو مُصدِره.") },
        { p: b("The parties to the contract of carriage evidenced by the eBL expressly agree that the electronic signature of the eBL, and of every act on it, is a valid signature, and undertake not to deny this.", "يتفق أطراف عقد النقل الذي يثبته سند الشحن الإلكتروني صراحة على أن التوقيع الإلكتروني للسند ولكل إجراء فيه توقيع صحيح، ويتعهدون بعدم إنكار ذلك.") },
      ],
    },
    {
      title: b("Amendment", "التعديل"),
      blocks: [
        { p: b("The holder may ask the Issuer to amend an eBL. While an amendment is asked, the eBL is with its Issuer for amendment: it cannot be transferred or surrendered, and its holder is unchanged.", "يجوز للحامل أن يطلب من المُصدِر تعديل سند الشحن الإلكتروني. وما دام التعديل مطلوباً، يكون السند لدى مُصدِره للتعديل: فلا يجوز نقله ولا تسليمه لاستلام البضاعة، ويبقى حامله كما هو.") },
        { p: b("The Issuer amends the eBL by issuing a new version of it in the Services. The new version replaces the earlier one, which ceases to have effect; the register keeps every version.", "يعدّل المُصدِر السند بإصدار نسخة جديدة منه في الخدمات، تحل محل النسخة السابقة التي يزول أثرها، ويحتفظ السجل بكل النسخ.") },
        { p: b("The Issuer may decline an amendment, giving its reason in the Services, and the holder may withdraw its request until the Issuer has acted on it. In either case the eBL stays as it was, with its holder.", "يجوز للمُصدِر الاعتذار عن التعديل مع بيان سببه في الخدمات، ويجوز للحامل سحب طلبه ما لم يتصرف فيه المُصدِر. وفي الحالتين يبقى السند كما كان، لدى حامله.") },
      ],
    },
    {
      title: b("Switch to paper", "التحويل إلى سند ورقي"),
      blocks: [
        { p: b("At any time before delivery of the goods covered by an eBL, the Issuer undertakes, at the request of its holder, to accept the return of the eBL, end it in the Services and issue a paper bill of lading in its place. The paper bill of lading replicates precisely the wording of the eBL, together with the terms and conditions contained in and incorporated by reference into the eBL. It states the date of issue of the eBL and the date of the switch to paper, and has attached to it a printout of the register's record of the holders and endorsements of the eBL between its issue and the switch. It includes a statement that the document has been converted, that the eBL ceases to have effect, and that all rights and liabilities relating to the document continue to have effect in relation to the paper bill of lading.", "يتعهد المُصدِر، في أي وقت قبل تسليم البضاعة التي يغطيها سند الشحن الإلكتروني، وبطلب حامله، بقبول إعادة السند وإنهائه في الخدمات وإصدار سند شحن ورقي بدلاً منه. ويطابق السند الورقي نص السند الإلكتروني تماماً، مع الشروط والأحكام الواردة فيه أو المدمجة فيه بالإحالة. ويبيّن تاريخ إصدار السند الإلكتروني وتاريخ التحويل إلى سند ورقي، ويُرفق به مستخرج من السجل يبيّن حاملي السند الإلكتروني وتظهيراته بين إصداره وتحويله. ويتضمن بياناً بأن المستند قد حُوِّل، وبأن السند الإلكتروني زال أثره، وبأن كل الحقوق والالتزامات المتعلقة بالمستند تبقى سارية بالنسبة إلى السند الورقي.") },
        { p: b("The Issuer may refuse a request only for a reason it records in the Services, which the holder sees; the eBL then stays electronic, with its holder.", "لا يجوز للمُصدِر رفض الطلب إلا لسبب يسجّله في الخدمات ويطّلع عليه الحامل، ويبقى السند عندئذ إلكترونياً لدى حامله.") },
        { p: b("In respect of any further requirements of the law applicable to the eBL, Sila is not liable and has no responsibility for ensuring that the switch to paper is valid under that law. Users should check the requirements of that law before switching to paper.", "فيما يتعلق بأي متطلبات أخرى في القانون المنطبق على السند، لا تُسأل صلة ولا تتحمل مسؤولية ضمان صحة التحويل إلى سند ورقي وفق ذلك القانون، وعلى المستخدمين التحقق من متطلباته قبل التحويل.") },
      ],
    },
    {
      title: b("One original", "أصل واحد"),
      blocks: [
        { p: b("Paper bills of lading are commonly issued in sets of three originals. Users are on notice that an eBL exists in one original only.", "تصدر سندات الشحن الورقية عادة في مجموعة من ثلاثة أصول. ويُنبَّه المستخدمون إلى أن سند الشحن الإلكتروني لا يوجد إلا في أصل واحد.") },
      ],
    },
    {
      title: b("Terms of the eBL", "شروط سند الشحن الإلكتروني"),
      blocks: [
        { p: b("The eBL sets out the terms chosen by its Issuer and is subject to those terms, to any terms incorporated by reference (from, for example, a charterparty) and to any provisions of an international convention or national law compulsorily applicable to a paper bill of lading, including, where it applies, Kuwait's Maritime Commercial Law (Decree-Law No. 28 of 1980). The Issuer, each and every Subsequent User and any third party transacting on the basis of the eBL agree that each and all of these terms apply to the eBL as a matter of law or, by this Rulebook, as a matter of contract.", "يتضمن سند الشحن الإلكتروني الشروط التي اختارها مُصدِره ويخضع لها، ولأي شروط مدمجة فيه بالإحالة (من مشارطة إيجار مثلاً)، ولأحكام أي اتفاقية دولية أو قانون وطني تنطبق وجوباً على سند الشحن الورقي، ومنها، حيث ينطبق، قانون التجارة البحرية الكويتي (المرسوم بقانون رقم 28 لسنة 1980). ويتفق المُصدِر وكل مستخدم لاحق وكل طرف ثالث يتعامل على أساس السند على سريان هذه الشروط جميعاً على السند بحكم القانون أو، بموجب هذه القواعد، بحكم العقد.") },
        { p: b("The carrier, as Issuer, may clause the eBL with remarks as to the leading marks, number, quantity, weight or apparent good order and condition of the goods, and such remarks have the same effect as if contained in a paper bill of lading.", "يجوز للناقل، بصفته المُصدِر، أن يُدرج في السند تحفظات على العلامات الرئيسية للبضاعة أو عددها أو كميتها أو وزنها أو حالتها الظاهرة، ويكون لهذه التحفظات الأثر ذاته كما لو وردت في سند شحن ورقي.") },
        { p: b("If the carrier is a Subsequent User, it may ask the Issuer to insert remarks in the eBL and, if the Issuer refuses to do so, it may call for a switch to paper in accordance with clause 12.", "إذا كان الناقل مستخدماً لاحقاً، جاز له أن يطلب من المُصدِر إدراج تحفظات في السند، فإن رفض جاز له طلب التحويل إلى سند ورقي وفق البند 12.") },
      ],
    },
    {
      title: b("Surrender for delivery", "التسليم لاستلام البضاعة"),
      blocks: [
        { p: b("The holder surrenders the eBL for delivery to the carrier's ship agent at the port of discharge, where that agent is a User, and otherwise to the carrier. The carrier or its agent accepts the surrender, or refuses it with its reason, in the Services. Until it answers, the eBL cannot be transferred.", "يسلّم الحامل سند الشحن الإلكتروني لاستلام البضاعة إلى الوكيل الملاحي للناقل في ميناء التفريغ متى كان مستخدماً، وإلا فإلى الناقل. ويقبل الناقل أو وكيله التسليم، أو يرفضه مع بيان سببه، في الخدمات. ولا يجوز نقل السند إلى أن يرد.") },
        { p: b("On acceptance, the eBL is accomplished: the register marks it surrendered, and no further transfer of it is possible. The carrier, or its agent, then issues the delivery order for the goods.", "عند القبول يُستوفى السند: يسجّله السجل مسلَّماً، ولا يعود نقله ممكناً. ثم يُصدر الناقل أو وكيله إذن التسليم للبضاعة.") },
        { p: b("On refusal, the eBL stays with its holder.", "عند الرفض يبقى السند لدى حامله.") },
        { p: b("The carrier is entitled to require reasonable proof (for example, official identification documents, or other documents agreed between the carrier and the holder) that the person taking delivery of the goods is entitled to do so.", "يحق للناقل أن يطلب إثباتاً معقولاً (كوثائق هوية رسمية، أو وثائق أخرى يتفق عليها الناقل والحامل) على أن الشخص الذي يستلم البضاعة يحق له استلامها.") },
      ],
    },
    {
      title: b("Other platforms", "المنصات الأخرى"),
      blocks: [
        { p: b("Where Sila is connected to an other platform, the holder may transfer an eBL to a party on that platform, or surrender it to a carrier there, in an envelope that Sila signs under the DCSA standards. Possession passes when the other platform confirms receipt; if it refuses the eBL, the eBL stays with its holder in the Services.", "متى كانت صلة متصلة بمنصة أخرى، جاز للحامل نقل سند الشحن الإلكتروني إلى طرف على تلك المنصة، أو تسليمه إلى ناقل عليها، في مظروف توقّعه صلة وفق معايير DCSA. وتنتقل الحيازة عندما تؤكد المنصة الأخرى الاستلام، فإن رفضته بقي السند لدى حامله في الخدمات.") },
        { p: b("An eBL received from an other platform is held in the Services under this Rulebook from its receipt, with the record of its history before it came to Sila.", "يُحاز سند الشحن الإلكتروني المستلَم من منصة أخرى في الخدمات وفق هذه القواعد من وقت استلامه، مع سجل تاريخه قبل وصوله إلى صلة.") },
        { p: b("Sila is not responsible for the operation of other platforms, nor for their rules.", "لا تتحمل صلة مسؤولية تشغيل المنصات الأخرى ولا قواعدها.") },
      ],
    },
    {
      title: b("Reliability and compliance with security standards", "الموثوقية والامتثال لمعايير الأمان"),
      blocks: [
        { p: b("Sila exercises reasonable endeavours to meet the reliability criteria set out in the UNCITRAL Model Law on Electronic Transferable Records (MLETR) and the United Kingdom's Electronic Trade Documents Act 2023. More specifically:", "تبذل صلة جهوداً معقولة لاستيفاء معايير الموثوقية الواردة في قانون الأونسيترال النموذجي بشأن السجلات الإلكترونية القابلة للتحويل وقانون المستندات التجارية الإلكترونية في المملكة المتحدة لسنة 2023، وعلى الأخص:") },
        { ul: [
          b("only Users that Sila has verified, acting through persons who each have their own account, can hold an eBL or act on it;", "لا يحوز سند الشحن الإلكتروني ولا يتصرف فيه إلا مستخدمون وثّقتهم صلة، يعملون من خلال أشخاص لكل منهم حسابه الخاص؛"),
          b("the register shows one holder for each eBL at any one time, and refuses any act by a User other than the one entitled to take it;", "يُظهر السجل حاملاً واحداً لكل سند في الوقت الواحد، ويرفض أي إجراء من مستخدم غير المستحق لاتخاذه؛"),
          b("every act on an eBL is signed by the person who takes it and kept in Sila's ledger, a tamper-evident record of every act;", "يوقّع كل إجراء في السند الشخصُ الذي يتخذه، ويُحفظ في السجل الموثّق لصلة، وهو سجل يكشف أي عبث بأي إجراء؛"),
          b("Sila exercises reasonable endeavours to implement and maintain internationally recognised standards on information security, such as ISO/IEC 27001, reviewed and updated as necessary;", "تبذل صلة جهوداً معقولة لتطبيق معايير أمن المعلومات المعترف بها دولياً، مثل ISO/IEC 27001، والمحافظة عليها، وتراجعها وتحدّثها عند الحاجة؛"),
          b("Sila protects electronic records with encryption in transit and at rest, and keeps them so that their integrity can be checked;", "تحمي صلة السجلات الإلكترونية بالتشفير أثناء نقلها وتخزينها، وتحفظها على نحو يتيح التحقق من سلامتها؛"),
          b("Sila reviews applicable regulations, industry standards and its security practices regularly, and adopts the updates they require.", "تراجع صلة الأنظمة المنطبقة ومعايير القطاع وممارسات الأمان لديها بانتظام، وتعتمد ما تتطلبه من تحديثات."),
        ] },
      ],
    },
    {
      title: b("Liability for errors, malfunction and corrections", "المسؤولية عن الأخطاء والأعطال والتصحيحات"),
      blocks: [
        { p: b("Sila is not under any liability whatsoever to any User or to any third party for any loss, damage or delay of whatsoever nature, whether direct or indirect, physical or financial, due to a cause or combination of causes any of which is beyond the reasonable control of Sila.", "لا تتحمل صلة أي مسؤولية أياً كانت تجاه أي مستخدم أو أي طرف ثالث عن أي خسارة أو ضرر أو تأخير من أي نوع، مباشراً كان أو غير مباشر، مادياً أو مالياً، يرجع إلى سبب أو أسباب يخرج أي منها عن سيطرة صلة المعقولة.") },
        { p: b("Sila does not represent or warrant that the Services will be error-free or free of viruses or other harmful components, that defects will be corrected, or that the Services will always be accessible. Sila does not warrant or represent that the information available on or through the Services will be correct, accurate, timely or otherwise reliable. Sila may make improvements or changes to the features, functionality or content of the Services at any time.", "لا تُقر صلة ولا تضمن خلو الخدمات من الأخطاء أو الفيروسات أو غيرها من المكونات الضارة، ولا تصحيح العيوب، ولا إتاحة الخدمات في كل وقت. ولا تضمن صلة صحة المعلومات المتاحة في الخدمات أو من خلالها أو دقتها أو حداثتها أو موثوقيتها. ويجوز لصلة إدخال تحسينات أو تغييرات على خصائص الخدمات أو وظائفها أو محتواها في أي وقت.") },
        { p: b("Except as provided in clause 18.2, Sila accepts liability, up to but not exceeding the limit in clause 19, where a User suffers loss, damage or delay directly caused by a failure of the Services for a reason within the reasonable control of Sila.", "فيما عدا ما ورد في البند 18.2، تقبل صلة المسؤولية، في حدود لا تتجاوز الحد الوارد في البند 19، متى لحق بالمستخدم خسارة أو ضرر أو تأخير ناتج مباشرة عن إخفاق في الخدمات لسبب يقع ضمن سيطرة صلة المعقولة.") },
      ],
    },
    {
      title: b("Limitation of liability", "تحديد المسؤولية"),
      blocks: [
        { p: b("If Sila is under any liability whatsoever, whether in contract, tort or otherwise, to a User or to any third party, that liability is limited to three hundred thousand Kuwaiti dinars (KWD 300,000) per User per year and one million five hundred thousand Kuwaiti dinars (KWD 1,500,000) overall per year, inclusive of all interest and costs.", "إذا ترتبت على صلة أي مسؤولية أياً كانت، عقدية أو تقصيرية أو غيرهما، تجاه مستخدم أو أي طرف ثالث، فإنها تُحدَّد بثلاثمئة ألف دينار كويتي (300,000 د.ك) لكل مستخدم في السنة، ومليون وخمسمئة ألف دينار كويتي (1,500,000 د.ك) إجمالاً في السنة، شاملة كل الفوائد والتكاليف.") },
        { p: b("Sila will insure its potential liability under this clause with insurers incorporated and regulated in the State of Kuwait, another member state of the Gulf Cooperation Council, a member state of the European Union, the United Kingdom, Switzerland or the United States.", "تؤمّن صلة على مسؤوليتها المحتملة بموجب هذا البند لدى شركات تأمين مؤسسة وخاضعة للرقابة في دولة الكويت أو دولة أخرى من دول مجلس التعاون لدول الخليج العربية أو دولة عضو في الاتحاد الأوروبي أو المملكة المتحدة أو سويسرا أو الولايات المتحدة.") },
      ],
    },
    {
      title: b("Force majeure", "القوة القاهرة"),
      blocks: [
        { p: b("For the purpose of this Rulebook, force majeure means any event or circumstance whatsoever beyond the reasonable control of Sila that prevents, hinders or delays the fulfilment of its obligations. Such events include, but are not limited to, acts of God, natural disasters, fires, explosions, pandemics, cyber attacks, government actions or restrictions, regulatory changes, labour strikes, power outages, network failures, technological errors or glitches in the technology employed, wars, civil unrest, terrorist activities or any other unforeseen events.", "يُقصد بالقوة القاهرة لأغراض هذه القواعد أي حدث أو ظرف أياً كان يخرج عن سيطرة صلة المعقولة ويمنع أداء التزاماتها أو يعيقه أو يؤخره. ومن ذلك، على سبيل المثال لا الحصر، الكوارث الطبيعية والحرائق والانفجارات والأوبئة والهجمات الإلكترونية والإجراءات أو القيود الحكومية والتغييرات التنظيمية والإضرابات العمالية وانقطاع الكهرباء وأعطال الشبكات والأخطاء أو الأعطال في التقنية المستخدمة والحروب والاضطرابات المدنية والأعمال الإرهابية أو أي أحداث أخرى غير متوقعة.") },
        { p: b("If a force majeure event occurs, Sila is not liable for any failure or delay in the performance of its obligations related to the Services, provided that the failure or delay is directly caused by the force majeure event.", "عند وقوع القوة القاهرة لا تُسأل صلة عن أي إخفاق أو تأخير في أداء التزاماتها المتعلقة بالخدمات، متى كان الإخفاق أو التأخير ناتجاً مباشرة عنها.") },
        { p: b("Sila makes reasonable efforts to notify affected Users of a force majeure event as soon as possible, takes reasonable steps to mitigate its effects, and resumes performance as soon as reasonably practicable.", "تبذل صلة جهوداً معقولة لإخطار المستخدمين المتأثرين بالقوة القاهرة في أقرب وقت ممكن، وتتخذ خطوات معقولة للتخفيف من آثارها، وتستأنف الأداء في أقرب وقت ممكن عملياً.") },
        { p: b("If a force majeure event continues for more than 48 hours, Sila may suspend or terminate the affected Services without liability. The parties then discuss possible alternative solutions, but Sila is not obliged to compensate any loss or damage resulting from the suspension or termination. An eBL affected may still be switched to paper under clause 12.", "إذا استمرت القوة القاهرة أكثر من 48 ساعة، جاز لصلة تعليق الخدمات المتأثرة أو إنهاؤها دون مسؤولية. ويتباحث الأطراف عندئذ في الحلول البديلة الممكنة، دون أن تلتزم صلة بالتعويض عن أي خسارة أو ضرر ناتج عن التعليق أو الإنهاء. ويجوز مع ذلك تحويل السند المتأثر إلى سند ورقي وفق البند 12.") },
        { p: b("Unless expressly agreed otherwise, force majeure does not waive any payment obligations accrued before the event, nor does it excuse obligations unrelated to the affected Services. This clause survives the termination or expiry of this Rulebook for any reason.", "ما لم يُتفق صراحة على خلاف ذلك، لا تُسقط القوة القاهرة أي التزامات بالدفع نشأت قبلها، ولا تُعفي من الالتزامات غير المتعلقة بالخدمات المتأثرة. ويبقى هذا البند سارياً بعد إنهاء هذه القواعد أو انقضائها لأي سبب.") },
      ],
    },
    {
      title: b("Compliance", "الامتثال"),
      blocks: [
        { p: b("Sila warrants that it holds any licence it needs to operate the Services.", "تضمن صلة أنها تحمل كل ترخيص تحتاجه لتشغيل الخدمات.") },
        { p: b("Sila may investigate complaints or reported breaches of this Rulebook and take any action it deems appropriate, including reporting suspected unlawful activity to law enforcement officials, regulators or other third parties, and disclosing to them any information necessary or appropriate, including User profiles, e-mail addresses, usage history, uploaded materials, IP addresses and traffic information.", "يجوز لصلة التحقيق في الشكاوى أو المخالفات المبلَّغ عنها لهذه القواعد، واتخاذ ما تراه مناسباً من إجراءات، ومن ذلك إبلاغ جهات إنفاذ القانون أو الجهات الرقابية أو غيرها عن أي نشاط يُشتبه في عدم مشروعيته، والإفصاح لها عن أي معلومات لازمة أو مناسبة، بما فيها بيانات المستخدمين وعناوين بريدهم الإلكتروني وسجل استخدامهم والمواد المرفوعة وعناوين IP وبيانات الحركة.") },
        { p: b("To monitor unlawful activity and prevent fraud, Sila keeps system logs and the history of Users' access to and interaction with the Services.", "لمراقبة النشاط غير المشروع ومنع الاحتيال، تحتفظ صلة بسجلات النظام وسجل دخول المستخدمين إلى الخدمات وتعاملهم معها.") },
        { p: b("Each person acting for a User signs with their own account's credentials. Sila cannot sign, transfer, surrender or otherwise act on an eBL on a User's behalf. Each User is responsible for its people's safe custody of their credentials and for removing, in the Services, anyone who no longer acts for it. Sila is not liable for any loss arising from the use of a User's credentials by anyone else, unless caused by Sila's own failure.", "يوقّع كل شخص يعمل عن المستخدم ببيانات دخول حسابه الخاص. ولا تستطيع صلة التوقيع على سند الشحن الإلكتروني أو نقله أو تسليمه أو التصرف فيه على أي وجه نيابة عن المستخدم. وكل مستخدم مسؤول عن محافظة الأشخاص لديه على سرية بيانات دخولهم، وعن إزالة كل من لم يعد يعمل عنه من الخدمات. ولا تُسأل صلة عن أي خسارة تنشأ عن استخدام غيرهم لبيانات دخول المستخدم، ما لم تنتج عن إخفاق صلة نفسها.") },
        { p: b("Sila screens Users, and the persons who sign for them, against sanctions lists. A possible match is reviewed by Sila alone; a match that Sila's reviewer confirms leads to suspension under clause 5.4.", "تفحص صلة المستخدمين ومن يوقّعون عنهم في قوائم العقوبات. ولا يراجع التطابق المحتمل إلا صلة، ويؤدي التطابق الذي يؤكده مراجع صلة إلى التعليق وفق البند 5.4.") },
      ],
    },
    {
      title: b("Governing law and jurisdiction", "القانون الواجب التطبيق والاختصاص"),
      blocks: [
        { p: b("This Rulebook is governed by and construed in accordance with English law. Where the bill of lading provides for a different law, this Rulebook is still construed in accordance with English law.", "تخضع هذه القواعد للقانون الإنجليزي وتُفسَّر وفقاً له. وإذا نص سند الشحن على قانون آخر، تبقى هذه القواعد مفسَّرة وفقاً للقانون الإنجليزي.") },
        { p: b("Any dispute or difference whatsoever between a User and Sila arising out of or in connection with this Rulebook is referred to arbitration in Kuwait under the rules of the Kuwait Commercial Arbitration Centre, in English. If for any reason the arbitration cannot proceed, the courts of the State of Kuwait have jurisdiction.", "يُحال أي نزاع أو خلاف أياً كان بين المستخدم وصلة ينشأ عن هذه القواعد أو يتصل بها إلى التحكيم في الكويت وفق قواعد مركز الكويت للتحكيم التجاري، باللغة الإنجليزية. وإذا تعذّر السير في التحكيم لأي سبب، تختص محاكم دولة الكويت.") },
        { p: b("Disputes between Users under the contract of carriage are governed by the law and jurisdiction that the eBL provides for.", "تخضع النزاعات بين المستخدمين بموجب عقد النقل للقانون والاختصاص اللذين ينص عليهما سند الشحن الإلكتروني.") },
        { p: b("Third parties transacting on the basis of an eBL are deemed to accept this Rulebook and all terms of the eBL, but no third party has any rights arising out of or in relation to this Rulebook, and the Contracts (Rights of Third Parties) Act 1999 does not apply.", "يُعد الأطراف الثالثة المتعاملون على أساس سند الشحن الإلكتروني قابلين لهذه القواعد ولكل شروط السند، دون أن يكون لأي طرف ثالث أي حقوق تنشأ عن هذه القواعد أو تتصل بها، ولا يسري قانون العقود (حقوق الأطراف الثالثة) لسنة 1999.") },
      ],
    },
    {
      title: b("Non-discrimination", "عدم التمييز"),
      blocks: [
        { p: b("An eBL or an electronic record shall not be denied legal effect, validity or enforceability on the sole ground that it was issued or used electronically.", "لا يُنكر على سند الشحن الإلكتروني أو السجل الإلكتروني أثره القانوني أو صحته أو قابليته للتنفيذ لمجرد أنه صدر أو استُخدم إلكترونياً.") },
      ],
    },
    {
      title: b("Changes to this Rulebook", "تعديل هذه القواعد"),
      blocks: [
        { p: b("Sila may revise this Rulebook and publishes each version, with its number and date, in the Services. A revision does not prejudice Users in relation to an eBL issued before it, which remains governed by the version under which it was issued.", "يجوز لصلة تعديل هذه القواعد، وتنشر كل إصدار برقمه وتاريخه في الخدمات. ولا يمس التعديل حقوق المستخدمين في شأن سند شحن إلكتروني صدر قبله، ويبقى ذلك السند خاضعاً للإصدار الذي صدر في ظله.") },
        { p: b("Each User accepts a new version, by the electronic signature of a person authorised to sign for it, before its next act on an eBL.", "يقبل كل مستخدم الإصدار الجديد، بالتوقيع الإلكتروني لشخص مفوَّض بالتوقيع عنه، قبل إجرائه التالي في أي سند شحن إلكتروني.") },
      ],
    },
    {
      title: b("Severability and entire agreement", "استقلالية البنود والاتفاق الكامل"),
      blocks: [
        { p: b("This Rulebook, together with the GT&C, constitutes the entire agreement for the access to and use of the Services for eBLs and the transfer of eBLs. If any provision of this Rulebook is unlawful, void or unenforceable, that provision is deemed severable from the remaining provisions and does not affect their validity and enforceability.", "تشكّل هذه القواعد، مع الشروط العامة، الاتفاق الكامل للوصول إلى الخدمات واستخدامها في شأن سندات الشحن الإلكترونية ونقلها. وإذا كان أي بند من هذه القواعد غير مشروع أو باطلاً أو غير قابل للتنفيذ، عُدّ مستقلاً عن البنود الأخرى، ولا يؤثر في صحتها وقابليتها للتنفيذ.") },
      ],
    },
    {
      title: b("Unauthorised use and questions", "الاستخدام غير المصرّح به والاستفسارات"),
      blocks: [
        { p: b("If a User believes there has been unauthorised use of its account or of an eBL, it must notify Sila at once at {email}.", "إذا اعتقد المستخدم بوقوع استخدام غير مصرّح به لحسابه أو لسند شحن إلكتروني، وجب عليه إبلاغ صلة فوراً على {email}.") },
        { p: b("For questions about this Rulebook or the Services, contact us at {email}.", "للاستفسار عن هذه القواعد أو الخدمات راسلونا على {email}.") },
      ],
    },
  ],
};
