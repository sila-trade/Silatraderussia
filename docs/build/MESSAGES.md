# Message catalogue

Every notice and e-mail Sila sends about a file, by who is told. Generated from `server/test/spec/messages.json`
(`scripts/messages/merge.mjs`), which every walk is checked against. `{file}`, `{goods}`, `{name}`, `{ref}`, `{date}` and `{n}` stand
for the file's particulars.

## To the agency (3)

| English | Arabic | E-mail |
|---|---|---|
| Cancelled · {file} | أُلغي · {file} | update |
| Filed in the customs system · {file} | قُدّم في النظام الجمركي · {file} | update |
| New file for you: {goods} | ملف جديد لكم: {goods} | notice only |

## To the agent (49)

| English | Arabic | E-mail |
|---|---|---|
| {name} asks you to arrange the customs clearance | يطلب المستورد {name} أن ترتّبوا التخليص الجمركي | notice only |
| {name} asks you to arrange the customs clearance · {file} | يطلب المستورد {name} أن ترتّبوا التخليص الجمركي · {file} | clearance_asked |
| {name} asks you to issue the bill of lading in {name}, and to issue the delivery order once the goods arrive | يطلب {name} إصدار سند الشحن في {name}، وإصدار إذن التسليم عند وصول البضاعة | notice only |
| {name} asks you to issue the bill of lading in {name}, and to issue the delivery order once the goods arrive · {file} | يطلب {name} إصدار سند الشحن في {name}، وإصدار إذن التسليم عند وصول البضاعة · {file} | bill_of_lading |
| {name} asks you to send the bill of lading, and to issue the delivery order once the goods arrive | يطلب {name} إرسال سند الشحن، وإصدار إذن التسليم عند وصول البضاعة | notice only |
| {name} asks you to send the bill of lading, and to issue the delivery order once the goods arrive · {file} | يطلب {name} إرسال سند الشحن، وإصدار إذن التسليم عند وصول البضاعة · {file} | documents_asked |
| {name} asks you to send the charter party bill of lading, and to issue the delivery order once the goods arrive | يطلب {name} إرسال بوليصة شحن مشارطة الإيجار، وإصدار إذن التسليم عند وصول البضاعة | notice only |
| {name} asks you to send the charter party bill of lading, and to issue the delivery order once the goods arrive · {file} | يطلب {name} إرسال بوليصة شحن مشارطة الإيجار، وإصدار إذن التسليم عند وصول البضاعة · {file} | documents_asked |
| {name} asks you to send the sea waybill, and to issue the delivery order now that the goods are in · {file} | يطلب {name} إرسال مستند الشحن البحري غير القابل للتداول، وإصدار إذن التسليم وقد وصلت البضاعة · {file} | documents_asked |
| {name} asks you to send the sea waybill, and to issue the delivery order once the goods arrive | يطلب {name} إرسال مستند الشحن البحري غير القابل للتداول، وإصدار إذن التسليم عند وصول البضاعة | notice only |
| {name} asks you to send the sea waybill, and to issue the delivery order once the goods arrive · {file} | يطلب {name} إرسال مستند الشحن البحري غير القابل للتداول، وإصدار إذن التسليم عند وصول البضاعة · {file} | documents_asked |
| {name} corrected the shipment's details · {file} | صحّح المستورد {name} تفاصيل الشحنة · {file} | update |
| {name} declined the order · {file} | اعتذر المورد {name} عن الطلب · {file} | decision, declined |
| {name} endorsed the bill of lading to {name} · {file} | {name} ظهّر سند الشحن إلى {name} · {file} | update |
| {name} gave its release to you for {name} · {file} | {name} أعطى إفراجه إليكم لصالح {name} · {file} | update |
| {name} gave its release to you for Al Rawdah Foods, Kuwait · {file} | {name} أعطى إفراجه إليكم لصالح Al Rawdah Foods, Kuwait · {file} | update |
| {name} had the bill of lading released by telex · {file} | طلب المورد {name} الإفراج البرقي عن سند الشحن · {file} | update |
| {name} handed you an original bill of lading · {file} | سلّمتكم {name} أصل سند الشحن · {file} | update |
| {name} has the bill of lading released by telex · {file} | تطلب {name} الإفراج البرقي عن بوليصة الشحن · {file} | update |
| {name} is waiting for {n} document | {name} بانتظار مستند واحد | notice only |
| {name} is waiting for {n} document · {file} | {name} بانتظار مستند واحد · {file} | reminder |
| {name} issued a shipping guarantee for {name} · {file} | أصدر {name} ضماناً ملاحياً للمستورد {name} · {file} | update |
| {name} names you as the airline's cargo agent | سمّتكم {name} بصفة وكيل الشحن لشركة الطيران | notice only |
| {name} names you as the airline's cargo agent · {file} | سمّتكم {name} بصفة وكيل الشحن لشركة الطيران · {file} | documents_asked |
| {name} names you as the forwarder's agent at the airport | سمّتكم {name} بصفة وكيل الشحن في المطار | notice only |
| {name} names you as the forwarder's agent at the airport · {file} | سمّتكم {name} بصفة وكيل الشحن في المطار · {file} | documents_asked |
| {name} names you as the forwarder's agent at the port | سمّتكم {name} بصفة وكيل الشحن في ميناء الوصول | notice only |
| {name} names you as the forwarder's agent at the port · {file} | سمّتكم {name} بصفة وكيل الشحن في ميناء الوصول · {file} | documents_asked |
| {name} names you as the shipping agent | سمّتكم {name} بصفة الوكيل الملاحي | notice only |
| {name} names you as the shipping agent · {file} | سمّتكم {name} بصفة الوكيل الملاحي · {file} | documents_asked |
| {name}'s bank issued a shipping guarantee · {file} | أصدر بنك {name} ضماناً ملاحياً · {file} | update |
| Bill of lading amended · {file} | عُدّلت سند الشحن · {file} | bill_of_lading |
| Cancelled · {file} | أُلغي · {file} | update |
| Codes confirmed · {file} | أُكّدت الرموز · {file} | notice only |
| Delivery order needs correction · {file} | إذن التسليم بحاجة إلى تصحيح · {file} | correction |
| Draft eBL approved · {file} | اعتُمدت مسودة سند الشحن الإلكتروني · {file} | bill_of_lading |
| eBL endorsed · {file} | ظُهّر سند الشحن الإلكتروني · {file} | notice only |
| eBL handed over · {file} | سُلّم سند الشحن الإلكتروني · {file} | notice only |
| eBL not taken by WAVE · {file} | لم تقبل WAVE سند الشحن الإلكتروني · {file} | notice only |
| eBL now held on WAVE · {file} | سند الشحن الإلكتروني الآن على WAVE · {file} | notice only |
| eBL surrendered to you for delivery · {file} | سُلّم إليكم سند الشحن الإلكتروني لاستلام البضاعة · {file} | ebl |
| eBL switched to paper · {file} | حُوّل سند الشحن الإلكتروني إلى سند ورقي · {file} | bank |
| eBL transferred · {file} | نُقل سند الشحن الإلكتروني · {file} | notice only |
| Original bill of lading handed in · {file} | سُلّم أصل سند الشحن · {file} | update |
| Original bills of lading received · {file} | استُلمت أصول سند الشحن · {file} | update |
| Paper originals asked · {file} | طُلبت أصول ورقية · {file} | bank |
| Paper originals asked of you · {file} | طُلبت منكم أصول ورقية · {file} | ebl |
| Ready to issue the eBL · {file} | سند الشحن الإلكتروني جاهز للإصدار · {file} | bill_of_lading |
| Temperature records needs correction · {file} | سجلات الحرارة بحاجة إلى تصحيح · {file} | correction |

## To the asked (1)

| English | Arabic | E-mail |
|---|---|---|
| {name} asks you for a document · {file} | يطلب البنك {name} منكم مستنداً · {file} | documents_asked |

## To the bank (1)

| English | Arabic | E-mail |
|---|---|---|
| Credit request withdrawn · {file} | سُحب طلب الاعتماد · {file} | bank |

## To the broker (166)

| English | Arabic | E-mail |
|---|---|---|
| {name} accepted the change to the order · {file} | قبل المورد {name} التغيير في الطلب · {file} | decision |
| {name} accepted the order · {file} | قبل المورد {name} الطلب · {file} | update |
| {name} asked {name} for the correction to the air waybill · {file} | طلبت {name} من {name} تصحيح وثيقة الشحن الجوي · {file} | notice only |
| {name} asked {name} for the correction to the bill of lading · {file} | طلبت {name} من {name} تصحيح سند الشحن · {file} | notice only |
| {name} asked {name} for the correction to the road consignment note (CMR) · {file} | طلبت {name} من {name} تصحيح سند النقل البري (CMR) · {file} | notice only |
| {name} asked {name} for the correction to the sea waybill · {file} | طلبت {name} من {name} تصحيح مستند الشحن البحري غير القابل للتداول · {file} | notice only |
| {name} asks · {file} | {name} تسأل · {file} | notice only |
| {name} asks for {n} documents | {name} تطلب مستندين | notice only |
| {name} asks for {n} documents · {file} | {name} تطلب مستندين · {file} | question |
| {name} asks for the amended commercial invoice | {name} تطلب نسخة معدّلة من الفاتورة التجارية | notice only |
| {name} asks for the amended commercial invoice · {file} | {name} تطلب نسخة معدّلة من الفاتورة التجارية · {file} | question |
| {name} asks you to clear shipment {file} | يطلب المستورد {name} أن تخلّصوا الشحنة {file} | appointment_asked |
| {name} corrected the shipment's details · {file} | صحّح المستورد {name} تفاصيل الشحنة · {file} | update |
| {name} declined the bill of lading · {file} | اعتذر الخط الملاحي {name} عن سند الشحن · {file} | declined |
| {name} declined the booking · {file} | اعتذر وكيل الشحن {name} عن الحجز · {file} | declined |
| {name} declined the change to the order · {file} | اعتذرت {name} عن التغيير في الطلب · {file} | decision |
| {name} declined the delivery order · {file} | اعتذر وكيل الشحن لشركة الطيران {name} عن إذن التسليم · {file} | declined |
| {name} declined the order · {file} | اعتذر المورد {name} عن الطلب · {file} | decision, declined |
| {name} declined the sea waybill · {file} | اعتذر الخط الملاحي {name} عن مستند الشحن البحري غير القابل للتداول · {file} | declined |
| {name} gave the shipment to another broker · {file} | سلّم المستورد {name} الشحنة إلى مخلّص آخر · {file} | appointment_answered |
| {name} had the bill of lading released by telex · {file} | طلب المورد {name} الإفراج البرقي عن سند الشحن · {file} | update |
| {name} is active on {name} again · {file} | أُعيد تفعيل حساب {name} في {name} · {file} | update |
| {name} is suspended on {name} · {file} | عُلّق حساب {name} في {name} · {file} | update |
| {name} marked the goods released by customs · {file} | سجّل المستورد {name} إفراج {name} عن البضاعة · {file} | update |
| {name} named you to clear {name}'s shipment on Sila | سمّتكم {name} لتخليص شحنة {name} في صلة | invite_broker |
| {name} recorded {name}'s industrial exemption · {file} | سجّل المستورد {name} الإعفاء الصناعي · {file} | update |
| {name} recorded goods returned · {file} | سجّل المستورد {name} البضائع المعادة · {file} | update |
| {name} recorded goods returned after repair · {file} | سجّل المستورد {name} البضائع المعادة بعد الإصلاح · {file} | update |
| {name} recorded KDIPA's investment exemption · {file} | سجّل المستورد {name} إعفاء هيئة تشجيع الاستثمار المباشر · {file} | update |
| {name} recorded the charities' exemption · {file} | سجّل المستورد {name} إعفاء الجمعيات الخيرية · {file} | update |
| {name} recorded the diplomatic exemption · {file} | سجّل المستورد {name} الإعفاء الدبلوماسي · {file} | update |
| {name} recorded the military exemption · {file} | سجّل المستورد {name} الإعفاء العسكري · {file} | update |
| {name} replied · {file} | ردّت {name} · {file} | notice only |
| {name} sends the documents for {name} · {file} | يرسل الطرف {name} المستندات عن {name} · {file} | notice only |
| {name} sent the {named} you asked for · {file} | أرسل المستورد {name} ما طلبتموه: {named} · {file} | update |
| {name} sent the original bills of lading back · {file} | أعاد المستورد {name} أصول سند الشحن · {file} | update |
| {name} sent the originals · {file} | أرسل المورد {name} الأصول · {file} | bank_act, update |
| {name} sent you {n} documents · {file} | أرسل المستورد {name} إليكم مستندين · {file} | bank, released |
| {name} sent you the {named} · {file} | أرسلت {name} إليكم {named} · {file} | released |
| {name} sent you the air waybill · {file} | أرسل المستورد {name} إليكم وثيقة الشحن الجوي · {file} | bank, released |
| {name} sent you the approval from another agency · {file} | أرسل المستورد {name} إليكم موافقة جهة حكومية أخرى · {file} | released |
| {name} sent you the Arab certificate of origin (GAFTA) · {file} | أرسل المستورد {name} إليكم شهادة المنشأ العربية (منطقة التجارة الحرة العربية) · {file} | released |
| {name} sent you the bill of lading · {file} | أرسل المستورد {name} إليكم سند الشحن · {file} | bank, released |
| {name} sent you the certificate of analysis · {file} | أرسل المستورد {name} إليكم شهادة التحليل · {file} | released |
| {name} sent you the certificate of origin · {file} | أرسل المستورد {name} إليكم شهادة المنشأ · {file} | released |
| {name} sent you the charter party bill of lading · {file} | أرسل المستورد {name} إليكم سند الشحن بموجب مشارطة الإيجار · {file} | released |
| {name} sent you the CITES permit · {file} | أرسل المستورد {name} إليكم تصريح سايتس · {file} | released |
| {name} sent you the commercial invoice · {file} | أرسل المستورد {name} إليكم الفاتورة التجارية · {file} | released |
| {name} sent you the corrected {named} · {file} | أرسلت {name} إليكم {named} بعد تصحيحه · {file} | released |
| {name} sent you the corrected air waybill · {file} | أرسل المستورد {name} إليكم وثيقة الشحن الجوي بعد تصحيحها · {file} | bank, released |
| {name} sent you the corrected approval from another agency · {file} | أرسل المستورد {name} إليكم موافقة جهة حكومية أخرى بعد تصحيحها · {file} | released |
| {name} sent you the corrected Arab certificate of origin (GAFTA) · {file} | أرسل المستورد {name} إليكم شهادة المنشأ العربية (منطقة التجارة الحرة العربية) بعد تصحيحها · {file} | released |
| {name} sent you the corrected bill of lading · {file} | أرسل المستورد {name} إليكم سند الشحن بعد تصحيحه · {file} | bank, released |
| {name} sent you the corrected certificate of analysis · {file} | أرسل المستورد {name} إليكم شهادة التحليل بعد تصحيحها · {file} | released |
| {name} sent you the corrected certificate of origin · {file} | أرسل المستورد {name} إليكم شهادة المنشأ بعد تصحيحها · {file} | released |
| {name} sent you the corrected charter party bill of lading · {file} | أرسل المستورد {name} إليكم سند الشحن بموجب مشارطة الإيجار بعد تصحيحه · {file} | released |
| {name} sent you the corrected CITES permit · {file} | أرسل المستورد {name} إليكم تصريح سايتس بعد تصحيحه · {file} | released |
| {name} sent you the corrected commercial invoice · {file} | أرسل المستورد {name} إليكم الفاتورة التجارية بعد تصحيحها · {file} | released |
| {name} sent you the corrected customs declaration at the first point of entry · {file} | أرسل المستورد {name} إليكم البيان الجمركي في منفذ الدخول الأول بعد تصحيحه · {file} | released |
| {name} sent you the corrected electronic bill of lading (eBL) · {file} | أرسل المستورد {name} إليكم سند الشحن الإلكتروني بعد تصحيحه · {file} | released |
| {name} sent you the corrected freight invoice · {file} | أرسل المستورد {name} إليكم فاتورة الشحن بعد تصحيحها · {file} | released |
| {name} sent you the corrected GCC certificate of origin · {file} | أرسل المستورد {name} إليكم شهادة المنشأ الخليجية بعد تصحيحها · {file} | released |
| {name} sent you the corrected Gulf type-examination certificate (G-mark) · {file} | أرسل المستورد {name} إليكم شهادة فحص النوع الخليجية (علامة G) بعد تصحيحها · {file} | released |
| {name} sent you the corrected halal certificate · {file} | أرسل المستورد {name} إليكم شهادة الحلال بعد تصحيحها · {file} | released |
| {name} sent you the corrected health certificate · {file} | أرسل المستورد {name} إليكم الشهادة الصحية بعد تصحيحها · {file} | released |
| {name} sent you the corrected import approval ({name}) · {file} | أرسل المستورد {name} إليكم موافقة استيراد ({name}) بعد تصحيحها · {file} | released |
| {name} sent you the corrected import approval (EPA) · {file} | أرسل المستورد {name} إليكم موافقة استيراد (الهيئة العامة للبيئة) بعد تصحيحها · {file} | released |
| {name} sent you the corrected import permit ({name}) · {file} | أرسل المستورد {name} إليكم إذن استيراد (الهيئة العامة للزراعة) بعد تصحيحه · {file} | released |
| {name} sent you the corrected import permit (PAAF) · {file} | أرسل المستورد {name} إليكم إذن استيراد (الهيئة العامة للزراعة) بعد تصحيحه · {file} | released |
| {name} sent you the corrected inspection certificate · {file} | أرسل المستورد {name} إليكم شهادة الفحص بعد تصحيحها · {file} | released |
| {name} sent you the corrected insurance certificate · {file} | أرسلت {name} إليكم شهادة التأمين بعد تصحيحها · {file} | released |
| {name} sent you the corrected insurance certificate or policy · {file} | أرسل المستورد {name} إليكم شهادة التأمين أو وثيقة التأمين بعد تصحيحها · {file} | released |
| {name} sent you the corrected insurance policy · {file} | أرسلت {name} إليكم وثيقة التأمين بعد تصحيحها · {file} | released |
| {name} sent you the corrected master's report on live animals · {file} | أرسل المستورد {name} إليكم تقرير الربان عن الحيوانات الحية بعد تصحيحه · {file} | released |
| {name} sent you the corrected multimodal bill of lading · {file} | أرسل المستورد {name} إليكم سند الشحن متعدد الوسائط بعد تصحيحه · {file} | released |
| {name} sent you the corrected packing list · {file} | أرسل المستورد {name} إليكم قائمة التعبئة بعد تصحيحها · {file} | released |
| {name} sent you the corrected phytosanitary certificate · {file} | أرسل المستورد {name} إليكم شهادة الصحة النباتية بعد تصحيحها · {file} | released |
| {name} sent you the corrected proforma invoice (no commercial value) · {file} | أرسل المستورد {name} إليكم فاتورة مبدئية (بدون قيمة تجارية) بعد تصحيحها · {file} | released |
| {name} sent you the corrected release request letter ({name}) · {file} | أرسل المستورد {name} إليكم كتاب طلب الإفراج ({name}) بعد تصحيحه · {file} | released |
| {name} sent you the corrected release request letter (Ministry of Health) · {file} | أرسل المستورد {name} إليكم كتاب طلب الإفراج (وزارة الصحة) بعد تصحيحه · {file} | released |
| {name} sent you the corrected road consignment note (CMR) · {file} | أرسل المستورد {name} إليكم سند النقل البري (CMR) بعد تصحيحه · {file} | bank, released |
| {name} sent you the corrected safety data sheet (SDS) · {file} | أرسل المستورد {name} إليكم صحيفة بيانات السلامة بعد تصحيحها · {file} | released |
| {name} sent you the corrected sea waybill · {file} | أرسل المستورد {name} إليكم مستند الشحن البحري غير القابل للتداول بعد تصحيحه · {file} | bank, released |
| {name} sent you the corrected technical inspection report (KUCAS) · {file} | أرسل المستورد {name} إليكم تقرير الفحص الفني (KUCAS) بعد تصحيحه · {file} | released |
| {name} sent you the corrected temperature records · {file} | أرسل المستورد {name} إليكم سجلات درجات الحرارة بعد تصحيحها · {file} | released |
| {name} sent you the corrected type approval ({name}) · {file} | أرسل المستورد {name} إليكم اعتماد النوع (هيئة الاتصالات) بعد تصحيحه · {file} | released |
| {name} sent you the corrected type approval (CITRA) · {file} | أرسل المستورد {name} إليكم اعتماد النوع (هيئة الاتصالات) بعد تصحيحه · {file} | released |
| {name} sent you the corrected undertaking not to dispose (chemicals) · {file} | أرسل المستورد {name} إليكم تعهد بعدم التصرف (المواد الكيميائية) بعد تصحيحه · {file} | released |
| {name} sent you the corrected veterinary certificate · {file} | أرسل المستورد {name} إليكم الشهادة البيطرية بعد تصحيحها · {file} | released |
| {name} sent you the corrected weight certificate · {file} | أرسل المستورد {name} إليكم شهادة الوزن بعد تصحيحها · {file} | released |
| {name} sent you the customs declaration at the first point of entry · {file} | أرسل المستورد {name} إليكم البيان الجمركي في منفذ الدخول الأول · {file} | released |
| {name} sent you the electronic bill of lading (eBL) · {file} | أرسل المستورد {name} إليكم سند الشحن الإلكتروني · {file} | released |
| {name} sent you the freight invoice · {file} | أرسل المستورد {name} إليكم فاتورة الشحن · {file} | released |
| {name} sent you the GCC certificate of origin · {file} | أرسل المستورد {name} إليكم شهادة المنشأ الخليجية · {file} | released |
| {name} sent you the Gulf type-examination certificate (G-mark) · {file} | أرسل المستورد {name} إليكم شهادة فحص النوع الخليجية (علامة G) · {file} | released |
| {name} sent you the halal certificate · {file} | أرسل المستورد {name} إليكم شهادة الحلال · {file} | released |
| {name} sent you the health certificate · {file} | أرسل المستورد {name} إليكم الشهادة الصحية · {file} | released |
| {name} sent you the import approval ({name}) · {file} | أرسل المستورد {name} إليكم موافقة استيراد ({name}) · {file} | released |
| {name} sent you the import approval (EPA) · {file} | أرسل المستورد {name} إليكم موافقة استيراد (الهيئة العامة للبيئة) · {file} | released |
| {name} sent you the import permit ({name}) · {file} | أرسل المستورد {name} إليكم إذن استيراد (الهيئة العامة للزراعة) · {file} | released |
| {name} sent you the import permit (PAAF) · {file} | أرسل المستورد {name} إليكم إذن استيراد (الهيئة العامة للزراعة) · {file} | released |
| {name} sent you the inspection certificate · {file} | أرسل المستورد {name} إليكم شهادة الفحص · {file} | released |
| {name} sent you the insurance certificate · {file} | أرسلت {name} إليكم شهادة التأمين · {file} | released |
| {name} sent you the insurance certificate or policy · {file} | أرسل المستورد {name} إليكم شهادة التأمين أو وثيقة التأمين · {file} | released |
| {name} sent you the insurance policy · {file} | أرسلت {name} إليكم وثيقة التأمين · {file} | released |
| {name} sent you the master's report on live animals · {file} | أرسل المستورد {name} إليكم تقرير الربان عن الحيوانات الحية · {file} | released |
| {name} sent you the multimodal bill of lading · {file} | أرسل المستورد {name} إليكم سند الشحن متعدد الوسائط · {file} | released |
| {name} sent you the packing list · {file} | أرسل المستورد {name} إليكم قائمة التعبئة · {file} | released |
| {name} sent you the phytosanitary certificate · {file} | أرسل المستورد {name} إليكم شهادة الصحة النباتية · {file} | released |
| {name} sent you the proforma invoice (no commercial value) · {file} | أرسل المستورد {name} إليكم فاتورة مبدئية (بدون قيمة تجارية) · {file} | released |
| {name} sent you the release request letter ({name}) · {file} | أرسل المستورد {name} إليكم كتاب طلب الإفراج ({name}) · {file} | released |
| {name} sent you the release request letter (Ministry of Health) · {file} | أرسل المستورد {name} إليكم كتاب طلب الإفراج (وزارة الصحة) · {file} | released |
| {name} sent you the road consignment note (CMR) · {file} | أرسل المستورد {name} إليكم سند النقل البري (CMR) · {file} | bank, released |
| {name} sent you the safety data sheet (SDS) · {file} | أرسل المستورد {name} إليكم صحيفة بيانات السلامة · {file} | released |
| {name} sent you the sea waybill · {file} | أرسل المستورد {name} إليكم مستند الشحن البحري غير القابل للتداول · {file} | bank, released |
| {name} sent you the technical inspection report (KUCAS) · {file} | أرسل المستورد {name} إليكم تقرير الفحص الفني (KUCAS) · {file} | released |
| {name} sent you the temperature records · {file} | أرسل المستورد {name} إليكم سجلات درجات الحرارة · {file} | released |
| {name} sent you the type approval ({name}) · {file} | أرسل المستورد {name} إليكم اعتماد النوع (هيئة الاتصالات) · {file} | released |
| {name} sent you the type approval (CITRA) · {file} | أرسل المستورد {name} إليكم اعتماد النوع (هيئة الاتصالات) · {file} | released |
| {name} sent you the undertaking not to dispose (chemicals) · {file} | أرسل المستورد {name} إليكم تعهد بعدم التصرف (المواد الكيميائية) · {file} | released |
| {name} sent you the veterinary certificate · {file} | أرسل المستورد {name} إليكم الشهادة البيطرية · {file} | released |
| {name} sent you the weight certificate · {file} | أرسل المستورد {name} إليكم شهادة الوزن · {file} | released |
| {name} shared the {named} with you · {file} | شارك المستورد {name} معكم {named} · {file} | received |
| {name} was removed from {name} · {file} | أُزيلت {name} من {name} · {file} | update |
| {name}'s bank issued a shipping guarantee · {file} | أصدر بنك {name} ضماناً ملاحياً · {file} | update |
| Antiquity reported · {file} | أُبلغ عن الأثر · {file} | update |
| Bill of lading amended · {file} | عُدّلت سند الشحن · {file} | bill_of_lading |
| Bill of lading: {name} issues it in {name} · {file} | سند الشحن: يصدره {name} في {name} · {file} | notice only |
| Bill of lading: {name} sends it · {file} | سند الشحن: يرسلها {name} · {file} | notice only |
| Cancelled · {file} | أُلغي · {file} | update |
| Charter party bill of lading: {name} sends it · {file} | بوليصة شحن مشارطة الإيجار: يرسلها {name} · {file} | notice only |
| Documents needed changed · {file} | تغيّرت المستندات المطلوبة · {file} | notice only |
| Duty paid · {file} | سُدّدت الرسوم · {file} | update |
| eBL endorsed · {file} | ظُهّر سند الشحن الإلكتروني · {file} | notice only |
| eBL handed over · {file} | سُلّم سند الشحن الإلكتروني · {file} | notice only |
| eBL not taken by WAVE · {file} | لم تقبل WAVE سند الشحن الإلكتروني · {file} | notice only |
| eBL now held on WAVE · {file} | سند الشحن الإلكتروني الآن على WAVE · {file} | notice only |
| eBL surrender accepted · {file} | قُبل تسلّم سند الشحن · {file} | ebl |
| eBL surrendered for delivery · {file} | سُلّم سند الشحن لاستلام البضاعة · {file} | notice only |
| eBL surrendered to {name} · {file} | سُلّم سند الشحن الإلكتروني إلى {name} · {file} | notice only |
| eBL switched to paper · {file} | حُوّل سند الشحن الإلكتروني إلى سند ورقي · {file} | bank |
| eBL transferred · {file} | نُقل سند الشحن الإلكتروني · {file} | notice only |
| Forwarder: {name} sends the transport document · {file} | وكيل الشحن: يرسل {name} مستند النقل · {file} | notice only |
| Free to sell · {file} | حرة للبيع · {file} | update |
| Goods received · {file} | استُلمت البضاعة · {file} | update |
| How the goods travel · {file} | طريقة نقل البضاعة · {file} | update |
| Import ban lifted: {name} circular {name}-{ref} · {file} | رُفع حظر الاستيراد: تعميم {name} {name}-{ref} · {file} | update |
| Import ban lifted: {name} circular {ref} · {file} | رُفع حظر الاستيراد: تعميم {name} {ref} · {file} | update |
| Import ban on the goods: {name} circular {name}-{ref} · {file} | حظر الاستيراد على البضاعة: تعميم {name} {name}-{ref} · {file} | update |
| Import ban on the goods: {name} circular {ref} · {file} | حظر الاستيراد على البضاعة: تعميم {name} {ref} · {file} | update |
| Message from {name} · {file} | رسالة من {name} · {file} | message |
| New dates · {file} | مواعيد جديدة · {file} | update |
| New file from {name} | ملف جديد من {name} | notice only |
| New file from {name} · {file} | ملف جديد من {name} · {file} | new_file |
| Original bills of lading received · {file} | استُلمت أصول سند الشحن · {file} | update |
| Paper originals asked · {file} | طُلبت أصول ورقية · {file} | bank |
| Precautionary measure lifted: {name} circular {name}-{ref} · {file} | رُفع الإجراء الاحترازي: تعميم {name} {name}-{ref} · {file} | update |
| Precautionary measure lifted: {name} circular {ref} · {file} | رُفع الإجراء الاحترازي: تعميم {name} {ref} · {file} | update |
| Precautionary measure on the goods: {name} circular {name}-{ref} · {file} | الإجراء الاحترازي على البضاعة: تعميم {name} {name}-{ref} · {file} | update |
| Precautionary measure on the goods: {name} circular {ref} · {file} | الإجراء الاحترازي على البضاعة: تعميم {name} {ref} · {file} | update |
| Printed matter deposited · {file} | أُودعت المطبوعات · {file} | update |
| Ready to declare · {file} | جاهز للبيان · {file} | ready |
| Reviewed by customs before arrival · {file} | راجعته {name} قبل الوصول · {file} | notice only |
| Sea waybill: {name} sends it · {file} | مستند الشحن البحري غير القابل للتداول: يرسلها {name} · {file} | notice only |
| Supplier: {name} · {file} | المورد: {name} · {file} | notice only |
| The delivery order changed after the declaration was prepared · {file} | تغيّرت إذن التسليم بعد إعداد البيان · {file} | update |

## To the clearance (4)

| English | Arabic | E-mail |
|---|---|---|
| {name} asks you to arrange the customs clearance | يطلب المستورد {name} أن ترتّبوا التخليص الجمركي | notice only |
| {name} asks you to arrange the customs clearance · {file} | يطلب المستورد {name} أن ترتّبوا التخليص الجمركي · {file} | clearance_asked |
| {name} declined to clear shipment {file} | اعتذر {name} عن تخليص الشحنة {file} | update |
| Cancelled · {file} | أُلغي · {file} | update |

## To the customs (31)

| English | Arabic | E-mail |
|---|---|---|
| {name} ({name}): Refused · {file} | {name}: مرفوضة · {file} | decision |
| {name} ({name}): Released · {file} | {name}: أُفرج عنها · {file} | update |
| {name} ({name}): Released to the licensed warehouse · {file} | {name}: أُفرج عنها إلى المستودع المرخص · {file} | update |
| {name} ({name}): Released under undertaking, pending the results · {file} | {name}: إفراج مؤقت بتعهد حتى ظهور النتائج · {file} | decision |
| {name} ({name}): Released under undertaking, pending the tests · {file} | {name}: إفراج مؤقت بتعهد حتى انتهاء الاختبارات · {file} | decision |
| {name} sent the file to you again · {file} | أرسل المستورد {name} الملف إليكم مجدداً · {file} | notice only |
| {name} withdrew the file · {file} | سحب المستورد {name} الملف · {file} | notice only |
| Another government agency: Released · {file} | جهة حكومية أخرى: أُفرج عنها · {file} | update |
| Cancelled · {file} | أُلغي · {file} | update |
| Central Bank of Kuwait (CBK): Released · {file} | بنك الكويت المركزي: أُفرج عنها · {file} | update |
| Communication and Information Technology Regulatory Authority (CITRA): Released · {file} | الهيئة العامة للاتصالات وتقنية المعلومات: أُفرج عنها · {file} | update |
| Declaration approved · {file} | اعتُمد البيان · {file} | update |
| Directorate General of Civil Aviation (DGCA): Released · {file} | الإدارة العامة للطيران المدني: أُفرج عنها · {file} | update |
| Environment Public Authority (EPA): Released · {file} | الهيئة العامة للبيئة: أُفرج عنها · {file} | update |
| Filed in the customs system · {file} | قُدّم في النظام الجمركي · {file} | update |
| Kuwait Fire Force (KFF): Released · {file} | قوة الإطفاء العام: أُفرج عنها · {file} | update |
| Kuwait Petroleum Corporation (KPC): Released · {file} | مؤسسة البترول الكويتية: أُفرج عنها · {file} | update |
| Ministry of Commerce and Industry (MOCI): Released · {file} | وزارة التجارة والصناعة: أُفرج عنها · {file} | update |
| Ministry of Communications: Released · {file} | وزارة المواصلات: أُفرج عنها · {file} | update |
| Ministry of Defence: Released · {file} | وزارة الدفاع: أُفرج عنها · {file} | update |
| Ministry of Health (MOH): Released to the licensed warehouse · {file} | وزارة الصحة: أُفرج عنها إلى المستودع المرخص · {file} | update |
| Ministry of Information: Released · {file} | وزارة الإعلام: أُفرج عنها · {file} | update |
| Ministry of Interior (MOI): Released · {file} | وزارة الداخلية: أُفرج عنها · {file} | update |
| National Council for Culture, Arts and Letters (NCCAL): Released · {file} | المجلس الوطني للثقافة والفنون والآداب: أُفرج عنها · {file} | update |
| New file sent in | ملف جديد مرسل | notice only |
| Physical examination · {file} | المعاينة · {file} | decision |
| Public Authority for Agriculture Affairs and Fish Resources (PAAF): Released · {file} | الهيئة العامة لشئون الزراعة والثروة السمكية: أُفرج عنها · {file} | update |
| Re-export declared · {file} | بيان إعادة التصدير · {file} | update |
| Release recorded · {file} | سُجّل الإفراج · {file} | notice only |
| The document you asked for is in | وصل المستند الذي طلبتموه | notice only |
| Your question was answered | أُجيب عن سؤالكم | notice only |

## To the forwarder (69)

| English | Arabic | E-mail |
|---|---|---|
| {n} overdue on {file} | مستند متأخر في {file} | reminder |
| {name} adds a point to the correction of the air waybill · {file} | تضيف {name} نقطة إلى تصحيح وثيقة الشحن الجوي · {file} | correction |
| {name} adds a point to the correction of the bill of lading · {file} | تضيف {name} نقطة إلى تصحيح سند الشحن · {file} | correction |
| {name} adds a point to the correction of the road consignment note (CMR) · {file} | تضيف {name} نقطة إلى تصحيح سند النقل البري (CMR) · {file} | correction |
| {name} adds a point to the correction of the sea waybill · {file} | تضيف {name} نقطة إلى تصحيح مستند الشحن البحري غير القابل للتداول · {file} | correction |
| {name} asks you to arrange the customs clearance | يطلب المستورد {name} أن ترتّبوا التخليص الجمركي | notice only |
| {name} asks you to arrange the customs clearance · {file} | يطلب المستورد {name} أن ترتّبوا التخليص الجمركي · {file} | clearance_asked |
| {name} corrected the shipment's details · {file} | صحّح المستورد {name} تفاصيل الشحنة · {file} | update |
| {name} declined the order · {file} | اعتذر المورد {name} عن الطلب · {file} | decision, declined |
| {name} declined to clear shipment {file} | اعتذر {name} عن تخليص الشحنة {file} | update |
| {name} endorsed the bill of lading to {name} · {file} | {name} ظهّر سند الشحن إلى {name} · {file} | update |
| {name} gave its release to you for {name} · {file} | {name} أعطى إفراجه إليكم لصالح {name} · {file} | update |
| {name} had the bill of lading released by telex · {file} | طلب المورد {name} الإفراج البرقي عن سند الشحن · {file} | update |
| {name} handed you an original bill of lading · {file} | سلّمتكم {name} أصل سند الشحن · {file} | update |
| {name} has the bill of lading released by telex · {file} | تطلب {name} الإفراج البرقي عن بوليصة الشحن · {file} | update |
| {name} is suspended on {name} · {file} | عُلّق حساب {name} في {name} · {file} | update |
| {name} is waiting for {n} document | {name} بانتظار مستند واحد | notice only |
| {name} is waiting for {n} document · {file} | {name} بانتظار مستند واحد · {file} | reminder |
| {name} needs {n} document | {name} تطلب مستنداً واحداً | notice only |
| {name} needs {n} document · {file} | {name} تطلب مستنداً واحداً · {file} | documents_asked, update |
| {name} needs {n} documents | {name} تطلب مستندين | notice only |
| {name} needs {n} documents · {file} | {name} تطلب مستندين · {file} | documents_asked |
| {name} needs your freight invoice | {name} تطلب فاتورة الشحن | notice only |
| {name} needs your freight invoice · {file} | {name} تطلب فاتورة الشحن · {file} | documents_asked |
| {name} sent the {named} you asked for · {file} | أرسل المستورد {name} ما طلبتموه: {named} · {file} | update |
| {name} sent the original bills of lading back · {file} | أعاد المستورد {name} أصول سند الشحن · {file} | update |
| {name} sent you {n} documents · {file} | أرسل المستورد {name} إليكم مستندين · {file} | bank, released |
| {name} sent you the commercial invoice · {file} | أرسل المستورد {name} إليكم الفاتورة التجارية · {file} | released |
| {name} sent you the corrected commercial invoice · {file} | أرسل المستورد {name} إليكم الفاتورة التجارية بعد تصحيحها · {file} | released |
| {name} sent you the corrected packing list · {file} | أرسل المستورد {name} إليكم قائمة التعبئة بعد تصحيحها · {file} | released |
| {name} sent you the corrected proforma invoice (no commercial value) · {file} | أرسل المستورد {name} إليكم فاتورة مبدئية (بدون قيمة تجارية) بعد تصحيحها · {file} | released |
| {name} sent you the packing list · {file} | أرسل المستورد {name} إليكم قائمة التعبئة · {file} | released |
| {name} sent you the proforma invoice (no commercial value) · {file} | أرسل المستورد {name} إليكم فاتورة مبدئية (بدون قيمة تجارية) · {file} | released |
| {name} shared the {named} with you · {file} | شارك المستورد {name} معكم {named} · {file} | received |
| {name} was removed from {name} · {file} | أُزيلت {name} من {name} · {file} | update |
| {name}'s bank issued a shipping guarantee · {file} | أصدر بنك {name} ضماناً ملاحياً · {file} | update |
| Air waybill needs correction · {file} | وثيقة الشحن الجوي بحاجة إلى تصحيح · {file} | correction, update |
| Air waybill: an amended copy is asked · {file} | وثيقة الشحن الجوي: مطلوب نسخة معدّلة · {file} | correction |
| Amendment asked on bill of lading {ref} | طُلب تعديل سند الشحن {ref} | notice only |
| Amendment asked on bill of lading {ref} · {file} | طُلب تعديل سند الشحن {ref} · {file} | bill_of_lading |
| B/L needs correction · {file} | سند الشحن بحاجة إلى تصحيح · {file} | correction |
| B/L: an amended copy is asked · {file} | سند الشحن: مطلوب نسخة معدّلة · {file} | correction |
| Cancelled · {file} | أُلغي · {file} | update |
| Codes confirmed · {file} | أُكّدت الرموز · {file} | notice only |
| Delivery order needs correction · {file} | إذن التسليم بحاجة إلى تصحيح · {file} | correction |
| Draft eBL approved · {file} | اعتُمدت مسودة سند الشحن الإلكتروني · {file} | bill_of_lading |
| eBL endorsed · {file} | ظُهّر سند الشحن الإلكتروني · {file} | notice only |
| eBL handed over · {file} | سُلّم سند الشحن الإلكتروني · {file} | notice only |
| eBL not taken by WAVE · {file} | لم تقبل WAVE سند الشحن الإلكتروني · {file} | notice only |
| eBL now held on WAVE · {file} | سند الشحن الإلكتروني الآن على WAVE · {file} | notice only |
| eBL surrender accepted · {file} | قُبل تسلّم سند الشحن · {file} | ebl |
| eBL surrendered for delivery · {file} | سُلّم سند الشحن لاستلام البضاعة · {file} | notice only |
| eBL surrendered to you for delivery · {file} | سُلّم إليكم سند الشحن الإلكتروني لاستلام البضاعة · {file} | ebl |
| eBL switched to paper · {file} | حُوّل سند الشحن الإلكتروني إلى سند ورقي · {file} | bank |
| eBL transferred · {file} | نُقل سند الشحن الإلكتروني · {file} | notice only |
| Freight invoice needs correction · {file} | فاتورة الشحن بحاجة إلى تصحيح · {file} | correction |
| New dates · {file} | مواعيد جديدة · {file} | update |
| Original bill of lading handed in · {file} | سُلّم أصل سند الشحن · {file} | update |
| Original bills of lading received · {file} | استُلمت أصول سند الشحن · {file} | update |
| Paper originals asked · {file} | طُلبت أصول ورقية · {file} | bank |
| Paper originals asked of you · {file} | طُلبت منكم أصول ورقية · {file} | ebl |
| Ready to issue the eBL · {file} | سند الشحن الإلكتروني جاهز للإصدار · {file} | bill_of_lading |
| Road consignment note needs correction · {file} | سند النقل البري بحاجة إلى تصحيح · {file} | correction |
| Road consignment note: an amended copy is asked · {file} | سند النقل البري: مطلوب نسخة معدّلة · {file} | correction |
| Sea waybill needs correction · {file} | مستند الشحن البحري بحاجة إلى تصحيح · {file} | correction, update |
| Sea waybill: an amended copy is asked · {file} | مستند الشحن البحري: مطلوب نسخة معدّلة · {file} | correction |
| Supplier: {name} · {file} | المورد: {name} · {file} | notice only |
| Temperature records needs correction · {file} | سجلات الحرارة بحاجة إلى تصحيح · {file} | correction |
| The goods changed: revise the draft eBL · {file} | تغيّرت البضاعة: عدّلوا مسودة سند الشحن الإلكتروني · {file} | bill_of_lading |

## To the forwarder's agent (1)

| English | Arabic | E-mail |
|---|---|---|
| {name} asks you to send its documents · {file} | تطلب منكم {name} إرسال مستنداتها · {file} | documents_asked, update |

## To the importer (271)

| English | Arabic | E-mail |
|---|---|---|
| {name} ({name}): Refused · {file} | {name}: مرفوضة · {file} | decision |
| {name} ({name}): Released · {file} | {name}: أُفرج عنها · {file} | update |
| {name} ({name}): Released to the licensed warehouse · {file} | {name}: أُفرج عنها إلى المستودع المرخص · {file} | update |
| {name} ({name}): Released under undertaking, pending the results · {file} | {name}: إفراج مؤقت بتعهد حتى ظهور النتائج · {file} | decision |
| {name} ({name}): Released under undertaking, pending the tests · {file} | {name}: إفراج مؤقت بتعهد حتى انتهاء الاختبارات · {file} | decision |
| {name} accepted amendment {n} · {file} | قبلت {name} التعديل {n} · {file} | update |
| {name} accepted shipment {file} | قبل المخلّص {name} الشحنة {file} | appointment_answered |
| {name} accepted the change to the order · {file} | قبل المورد {name} التغيير في الطلب · {file} | decision |
| {name} accepted the documents as complying · {file} | قبل {name} المستندات مطابقةً · {file} | decision |
| {name} accepted the order · {file} | قبل المورد {name} الطلب · {file} | update |
| {name} accepted your appointment | قبل المخلّص {name} تفويضكم | notice only |
| {name} accepted your appointment · {file} | قبل المخلّص {name} تفويضكم · {file} | appointment_answered |
| {name} agreed to handle the collection · {file} | قبل {name} التحصيل · {file} | update |
| {name} agrees to cancel letter of credit {ref} · {file} | يوافق المورد {name} على إلغاء الاعتماد {ref} · {file} | decision |
| {name} asks · {file} | {name} تسأل · {file} | notice only |
| {name} asks for {n} documents | {name} تطلب مستندين | notice only |
| {name} asks for {n} documents · {file} | {name} تطلب مستندين · {file} | question |
| {name} asks for a correction to the air waybill · {file} | {name} تطلب تصحيح وثيقة الشحن الجوي · {file} | correction |
| {name} asks for a correction to the bill of lading · {file} | {name} تطلب تصحيح سند الشحن · {file} | correction |
| {name} asks for a correction to the road consignment note (CMR) · {file} | {name} تطلب تصحيح سند النقل البري (CMR) · {file} | correction |
| {name} asks for a correction to the sea waybill · {file} | {name} تطلب تصحيح مستند الشحن البحري غير القابل للتداول · {file} | correction |
| {name} asks for the amended commercial invoice | {name} تطلب نسخة معدّلة من الفاتورة التجارية | notice only |
| {name} asks for the amended commercial invoice · {file} | {name} تطلب نسخة معدّلة من الفاتورة التجارية · {file} | question |
| {name} asks you for a document · {file} | يطلب البنك {name} منكم مستنداً · {file} | documents_asked |
| {name} asks you for the {name} contract, the purchase order · {file} | يطلب منكم {name} عقد البيع، أمر الشراء · {file} | update |
| {name} asks you for the insurance policy, the sales contract, the purchase order · {file} | يطلب منكم {name} وثيقة التأمين، عقد البيع، أمر الشراء · {file} | update |
| {name} asks you for the sales contract, the purchase order · {file} | يطلب منكم {name} عقد البيع، أمر الشراء · {file} | update |
| {name} asks you to accept the draft for USD {n}{ref} · {file} | يطلب {name} قبولكم الكمبيالة بمبلغ USD {n}{ref} · {file} | presented |
| {name} asks you to accept the draft for USD {ref} · {file} | يطلب {name} قبولكم الكمبيالة بمبلغ USD {ref} · {file} | presented |
| {name} asks you to pay USD {n}{ref} for {name}' documents · {file} | يطلب {name} سداد USD {n}{ref} مقابل مستندات {name} · {file} | presented |
| {name} asks you to pay USD {n}{ref} for {name}'s documents · {file} | يطلب {name} سداد USD {n}{ref} مقابل مستندات {name} · {file} | presented |
| {name} asks you to pay USD {ref} for {name}' documents · {file} | يطلب {name} سداد USD {ref} مقابل مستندات {name} · {file} | presented |
| {name} asks you to pay USD {ref} for {name}'s documents · {file} | يطلب {name} سداد USD {ref} مقابل مستندات {name} · {file} | presented |
| {name} buys the goods on {name}' documents: agree its Murabaha sale · {file} | يشتري {name} البضاعة بمستندات {name}: وافقوا على بيع المرابحة · {file} | presented |
| {name} buys the goods on {name}'s documents: agree its Murabaha sale · {file} | يشتري {name} البضاعة بمستندات {name}: وافقوا على بيع المرابحة · {file} | presented |
| {name} cancelled its shipping guarantee · {file} | ألغى {name} ضمانه الملاحي · {file} | update |
| {name} confirmed your payment arrived · {file} | أكّد المورد {name} وصول دفعتكم · {file} | update |
| {name} couldn't verify {name} | تعذّر على {name} توثيق {name} | notice only |
| {name} couldn't verify {name} · {file} | تعذّر على {name} توثيق {name} · {file} | update |
| {name} declaration at the first point of entry corrected · {file} | صُحّح البيان الجمركي في منفذ الدخول الأول · {file} | update |
| {name} declaration at the first point of entry submitted · {file} | قُدّم البيان الجمركي في منفذ الدخول الأول · {file} | received |
| {name} declined shipment {file} | اعتذر المخلّص {name} عن الشحنة {file} | appointment_answered |
| {name} declined the amendment to the letter of credit · {file} | اعتذر {name} عن تعديل الاعتماد المستندي · {file} | decision |
| {name} declined the bill of lading · {file} | اعتذر الخط الملاحي {name} عن سند الشحن · {file} | declined |
| {name} declined the booking · {file} | اعتذر وكيل الشحن {name} عن الحجز · {file} | declined |
| {name} declined the change to the order · {file} | اعتذرت {name} عن التغيير في الطلب · {file} | decision |
| {name} declined the collection · {file} | اعتذر {name} عن التحصيل · {file} | update |
| {name} declined the delivery order · {file} | اعتذر وكيل الشحن لشركة الطيران {name} عن إذن التسليم · {file} | declined |
| {name} declined the letter of credit · {file} | اعتذر {name} عن الاعتماد المستندي · {file} | update |
| {name} declined the order · {file} | اعتذر المورد {name} عن الطلب · {file} | decision, declined |
| {name} declined the sea waybill · {file} | اعتذر الخط الملاحي {name} عن مستند الشحن البحري غير القابل للتداول · {file} | declined |
| {name} declined your appointment | اعتذر المخلّص {name} عن تفويضكم | notice only |
| {name} declined your appointment · {file} | اعتذر المخلّص {name} عن تفويضكم · {file} | appointment_answered |
| {name} endorsed the bill of lading to you · {file} | {name} ظهّر سند الشحن إليكم · {file} | update |
| {name} filed the declaration in the customs system · {file} | قدّم {name} البيان في النظام الجمركي · {file} | update |
| {name} gave its release to {name} for Al Rawdah Foods, Kuwait · {file} | {name} أعطى إفراجه إلى {name} لصالح Al Rawdah Foods, Kuwait · {file} | update |
| {name} gave its release to {name} for you · {file} | {name} أعطى إفراجه إلى {name} لصالحكم · {file} | update |
| {name} gave the carrier its release for Al Rawdah Foods, Kuwait · {file} | {name} أعطى الناقل إفراجه لصالح Al Rawdah Foods, Kuwait · {file} | update |
| {name} gave the carrier its release for you · {file} | {name} أعطى الناقل إفراجه لصالحكم · {file} | update |
| {name} grants the financing · {file} | يمنح {name} التمويل · {file} | update |
| {name} had the bill of lading released by telex · {file} | طلب المورد {name} الإفراج البرقي عن سند الشحن · {file} | update |
| {name} honours {name}' documents under the credit: agree its Murabaha sale · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: وافقوا على بيع المرابحة · {file} | presented |
| {name} honours {name}' documents under the credit: settle EUR {n}{ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: سوّوا EUR {n}{ref} · {file} | presented |
| {name} honours {name}' documents under the credit: settle USD {n}{ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: سوّوا USD {n}{ref} · {file} | presented |
| {name} honours {name}' documents under the credit: settle USD {ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: سوّوا USD {ref} · {file} | presented |
| {name} honours {name}' documents under the credit: sign its trust receipt for EUR {n}{ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: وقّعوا إيصال الأمانة بمبلغ EUR {n}{ref} · {file} | presented |
| {name} honours {name}' documents under the credit: sign its trust receipt for USD {n}{ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: وقّعوا إيصال الأمانة بمبلغ USD {n}{ref} · {file} | presented |
| {name} honours {name}' documents under the credit: sign its trust receipt for USD {ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: وقّعوا إيصال الأمانة بمبلغ USD {ref} · {file} | presented |
| {name} honours {name}'s documents under the credit: agree its Murabaha sale · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: وافقوا على بيع المرابحة · {file} | presented |
| {name} honours {name}'s documents under the credit: settle EUR {n}{ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: سوّوا EUR {n}{ref} · {file} | presented |
| {name} honours {name}'s documents under the credit: settle USD {n}{ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: سوّوا USD {n}{ref} · {file} | presented |
| {name} honours {name}'s documents under the credit: settle USD {ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: سوّوا USD {ref} · {file} | presented |
| {name} honours {name}'s documents under the credit: sign its trust receipt for EUR {n}{ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: وقّعوا إيصال الأمانة بمبلغ EUR {n}{ref} · {file} | presented |
| {name} honours {name}'s documents under the credit: sign its trust receipt for USD {n}{ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: وقّعوا إيصال الأمانة بمبلغ USD {n}{ref} · {file} | presented |
| {name} honours {name}'s documents under the credit: sign its trust receipt for USD {ref} · {file} | يسدّد {name} قيمة مستندات {name} بموجب الاعتماد: وقّعوا إيصال الأمانة بمبلغ USD {ref} · {file} | presented |
| {name} is active on {name} again · {file} | أُعيد تفعيل حساب {name} في {name} · {file} | update |
| {name} is suspended on {name} · {file} | عُلّق حساب {name} في {name} · {file} | update |
| {name} keeps letter of credit {ref} · {file} | يُبقي المورد {name} الاعتماد {ref} · {file} | decision |
| {name} named {name} to clear the shipment | سمّى الناقل {name} {name} لتخليص الشحنة | notice only |
| {name} named {name} to clear the shipment · {file} | سمّى الناقل {name} {name} لتخليص الشحنة · {file} | broker_named, update |
| {name} opened a file for you: name your supplier | فتح {name} ملفاً لكم: سمّوا مورّدكم | notice only |
| {name} opened a file for you: name your supplier · {file} | فتح {name} ملفاً لكم: سمّوا مورّدكم · {file} | new_file |
| {name} pays for {name}' documents: sign its trust receipt for EUR {n}{ref} · {file} | يدفع {name} قيمة مستندات {name}: وقّعوا إيصال الأمانة بمبلغ EUR {n}{ref} · {file} | presented |
| {name} pays for {name}' documents: sign its trust receipt for USD {n}{ref} · {file} | يدفع {name} قيمة مستندات {name}: وقّعوا إيصال الأمانة بمبلغ USD {n}{ref} · {file} | presented |
| {name} pays for {name}' documents: sign its trust receipt for USD {ref} · {file} | يدفع {name} قيمة مستندات {name}: وقّعوا إيصال الأمانة بمبلغ USD {ref} · {file} | presented |
| {name} pays for {name}'s documents: sign its trust receipt for EUR {n}{ref} · {file} | يدفع {name} قيمة مستندات {name}: وقّعوا إيصال الأمانة بمبلغ EUR {n}{ref} · {file} | presented |
| {name} pays for {name}'s documents: sign its trust receipt for USD {n}{ref} · {file} | يدفع {name} قيمة مستندات {name}: وقّعوا إيصال الأمانة بمبلغ USD {n}{ref} · {file} | presented |
| {name} pays for {name}'s documents: sign its trust receipt for USD {ref} · {file} | يدفع {name} قيمة مستندات {name}: وقّعوا إيصال الأمانة بمبلغ USD {ref} · {file} | presented |
| {name} presented the documents to {name} · {file} | قدّم المورد {name} المستندات إلى {name} · {file} | update |
| {name} received the originals · {file} | تسلّم {name} الأصول · {file} | update |
| {name} refused the documents · {file} | رفض {name} المستندات · {file} | correction, presented |
| {name} rejected amendment {n} · {file} | رفضت {name} التعديل {n} · {file} | update |
| {name} released the documents to another party · {file} | أفرج {name} عن المستندات لطرف آخر · {file} | decision |
| {name} released the documents to you · {file} | أفرج {name} عن المستندات إليكم · {file} | decision |
| {name} replied · {file} | ردّت {name} · {file} | notice only |
| {name} sends the documents for {name} · {file} | يرسل الطرف {name} المستندات عن {name} · {file} | notice only |
| {name} sent the cancellation of the credit · {file} | أرسل {name} إلغاء الاعتماد · {file} | notice only |
| {name} sent the documents for collection to {name} · {file} | أرسل المورد {name} المستندات للتحصيل إلى {name} · {file} | update |
| {name} sent the originals · {file} | أرسل المورد {name} الأصول · {file} | bank_act, update |
| {name} sent the originals to {name} · {file} | أرسل المورد {name} الأصول إلى {name} · {file} | update |
| {name} sold you the goods under Murabaha · {file} | باعكم {name} البضاعة مرابحةً · {file} | update |
| {name} took up the documents on your waiver · {file} | قبل {name} المستندات بناءً على تنازلكم · {file} | decision |
| {name} was removed from {name} · {file} | أُزيلت {name} من {name} · {file} | update |
| {name}: accepted draft protested and returned to the seller · {file} | {name}: احتُجّ على الكمبيالة المقبولة وأُعيدت إلى البائع · {file} | update |
| {name}: accepted draft returned to the seller · {file} | {name}: أُعيدت الكمبيالة المقبولة إلى البائع · {file} | update |
| {name}: documents released to you · {file} | {name}: أُفرج عن المستندات إليكم · {file} | update |
| {name}: documents returned to the presenter · {file} | {name}: أُعيدت المستندات إلى مقدّمها · {file} | update |
| {name}: documents returned to the seller · {file} | {name}: أُعيدت المستندات إلى البائع · {file} | update |
| {name}: draft accepted, documents released to you · {file} | {name}: قُبلت الكمبيالة وأُفرج عن المستندات إليكم · {file} | update |
| {name}: draft not accepted by you · {file} | {name}: لم تقبلوا الكمبيالة · {file} | update |
| {name}: draft not paid at maturity · {file} | {name}: لم تُسدَّد الكمبيالة في موعد استحقاقها · {file} | decision, update |
| {name}: draft paid · {file} | {name}: سُدّدت الكمبيالة · {file} | update |
| {name}: draft protested, documents returned to the seller · {file} | {name}: احتُجّ على الكمبيالة وأُعيدت المستندات إلى البائع · {file} | update |
| {name}: not paid by you · {file} | {name}: لم تسدّدوا · {file} | update |
| {name}: paid, documents released to you · {file} | {name}: سُدّدت وأُفرج عن المستندات إليكم · {file} | update |
| {name}: proceeds remitted to the seller · {file} | {name}: حُوّلت الحصيلة إلى البائع · {file} | update |
| {named} submitted · {file} | قُدّم {named} · {file} | received |
| Air waybill corrected · {file} | صُحّحت وثيقة الشحن الجوي · {file} | update |
| Air waybill needs correction · {file} | وثيقة الشحن الجوي بحاجة إلى تصحيح · {file} | correction, update |
| Air waybill sent back to {name} · {file} | إعادة وثيقة الشحن الجوي إلى {name} للتصحيح · {file} | notice only |
| Air waybill submitted · {file} | قُدّمت وثيقة الشحن الجوي · {file} | received |
| Amendment {n} to letter of credit {ref} from {name} · {file} | التعديل {n} على الاعتماد {ref} من {name} · {file} | update |
| Another government agency: Released · {file} | جهة حكومية أخرى: أُفرج عنها · {file} | update |
| Arab certificate of origin (GAFTA) corrected · {file} | صُحّحت شهادة المنشأ العربية (منطقة التجارة الحرة العربية) · {file} | update |
| Arab certificate of origin (GAFTA) needs correction · {file} | شهادة المنشأ العربية (منطقة التجارة الحرة العربية) بحاجة إلى تصحيح · {file} | correction, update |
| Arab certificate of origin (GAFTA) sent back to {name} · {file} | إعادة شهادة المنشأ العربية (منطقة التجارة الحرة العربية) إلى {name} للتصحيح · {file} | notice only |
| Arab certificate of origin (GAFTA) submitted · {file} | قُدّمت شهادة المنشأ العربية (منطقة التجارة الحرة العربية) · {file} | received |
| B/L sent back to {name} · {file} | إعادة سند الشحن إلى {name} للتصحيح · {file} | notice only |
| Beneficiary's certificate submitted · {file} | قُدّمت شهادة المستفيد · {file} | received |
| Bill of exchange corrected · {file} | صُحّحت الكمبيالة · {file} | update |
| Bill of exchange submitted · {file} | قُدّمت الكمبيالة · {file} | received |
| Bill of lading amended · {file} | عُدّلت سند الشحن · {file} | bill_of_lading |
| Bill of lading corrected · {file} | صُحّح سند الشحن · {file} | update |
| Bill of lading needs correction · {file} | سند الشحن بحاجة إلى تصحيح · {file} | update |
| Bill of lading submitted · {file} | قُدّم سند الشحن · {file} | received |
| Bill of lading: {name} issues it in {name} · {file} | سند الشحن: يصدره {name} في {name} · {file} | notice only |
| Bill of lading: {name} sends it · {file} | سند الشحن: يرسلها {name} · {file} | notice only |
| Cancelled · {file} | أُلغي · {file} | update |
| Central Bank of Kuwait (CBK): Released · {file} | بنك الكويت المركزي: أُفرج عنها · {file} | update |
| Certificate of analysis corrected · {file} | صُحّحت شهادة التحليل · {file} | update |
| Certificate of analysis needs correction · {file} | شهادة التحليل بحاجة إلى تصحيح · {file} | correction, update |
| Certificate of analysis sent back to {name} · {file} | إعادة شهادة التحليل إلى {name} للتصحيح · {file} | notice only |
| Certificate of analysis submitted · {file} | قُدّمت شهادة التحليل · {file} | received |
| Certificate of origin corrected · {file} | صُحّحت شهادة المنشأ · {file} | update |
| Certificate of origin needs correction · {file} | شهادة المنشأ بحاجة إلى تصحيح · {file} | correction, update |
| Certificate of origin sent back to {name} · {file} | إعادة شهادة المنشأ إلى {name} للتصحيح · {file} | notice only |
| Certificate of origin submitted · {file} | قُدّمت شهادة المنشأ · {file} | received |
| Charter party bill of lading submitted · {file} | قُدّم سند الشحن بموجب مشارطة الإيجار · {file} | received |
| Charter party bill of lading: {name} sends it · {file} | بوليصة شحن مشارطة الإيجار: يرسلها {name} · {file} | notice only |
| Choose a broker for {file} | اختاروا مخلّصاً للملف {file} | update |
| CITES permit submitted · {file} | قُدّم تصريح سايتس · {file} | notice only |
| Codes confirmed · {file} | أُكّدت الرموز · {file} | notice only |
| Commercial invoice corrected · {file} | صُحّحت الفاتورة التجارية · {file} | update |
| Commercial invoice needs correction · {file} | الفاتورة التجارية بحاجة إلى تصحيح · {file} | update |
| Commercial invoice submitted · {file} | قُدّمت الفاتورة التجارية · {file} | received |
| Communication and Information Technology Regulatory Authority (CITRA): Released · {file} | الهيئة العامة للاتصالات وتقنية المعلومات: أُفرج عنها · {file} | update |
| Declaration approved · {file} | اعتُمد البيان · {file} | update |
| Delivery order corrected · {file} | صُحّح إذن التسليم · {file} | update |
| Delivery order sent back to {name} · {file} | إعادة إذن التسليم إلى {name} للتصحيح · {file} | notice only |
| Delivery order submitted · {file} | قُدّم إذن التسليم · {file} | received |
| Directorate General of Civil Aviation (DGCA): Released · {file} | الإدارة العامة للطيران المدني: أُفرج عنها · {file} | update |
| Documents needed changed · {file} | تغيّرت المستندات المطلوبة · {file} | notice only |
| eBL {ref} from {name} | سند شحن إلكتروني {ref} من {name} | notice only |
| eBL {ref} from {name} · {file} | سند شحن إلكتروني {ref} من {name} · {file} | ebl |
| eBL endorsed · {file} | ظُهّر سند الشحن الإلكتروني · {file} | notice only |
| eBL handed over · {file} | سُلّم سند الشحن الإلكتروني · {file} | notice only |
| eBL issued · {file} | صدر سند الشحن الإلكتروني · {file} | bill_of_lading |
| eBL not taken by WAVE · {file} | لم تقبل WAVE سند الشحن الإلكتروني · {file} | notice only |
| eBL now held on WAVE · {file} | سند الشحن الإلكتروني الآن على WAVE · {file} | notice only |
| eBL surrender accepted · {file} | قُبل تسلّم سند الشحن · {file} | ebl |
| eBL surrendered to {name} · {file} | سُلّم سند الشحن الإلكتروني إلى {name} · {file} | notice only |
| eBL switched to paper · {file} | حُوّل سند الشحن الإلكتروني إلى سند ورقي · {file} | bank |
| Environment Public Authority (EPA): Released · {file} | الهيئة العامة للبيئة: أُفرج عنها · {file} | update |
| Filed in the customs system · {file} | قُدّم في النظام الجمركي · {file} | update |
| First entry declaration sent back to {name} · {file} | إعادة بيان منفذ الدخول الأول إلى {name} للتصحيح · {file} | notice only |
| Forwarder: {name} sends the transport document · {file} | وكيل الشحن: يرسل {name} مستند النقل · {file} | notice only |
| Free to sell · {file} | حرة للبيع · {file} | update |
| Freight invoice corrected · {file} | صُحّحت فاتورة الشحن · {file} | update |
| Freight invoice sent back to {name} · {file} | إعادة فاتورة الشحن إلى {name} للتصحيح · {file} | notice only |
| Freight invoice submitted · {file} | قُدّمت فاتورة الشحن · {file} | received |
| Gate pass issued · {file} | صدر تصريح الخروج · {file} | update |
| GCC certificate of origin corrected · {file} | صُحّحت شهادة المنشأ الخليجية · {file} | update |
| GCC certificate of origin needs correction · {file} | شهادة المنشأ الخليجية بحاجة إلى تصحيح · {file} | correction, update |
| GCC certificate of origin sent back to {name} · {file} | إعادة شهادة المنشأ الخليجية إلى {name} للتصحيح · {file} | notice only |
| GCC certificate of origin submitted · {file} | قُدّمت شهادة المنشأ الخليجية · {file} | received |
| Gulf type-examination certificate (G-mark) submitted · {file} | قُدّمت شهادة فحص النوع الخليجية (علامة G) · {file} | notice only |
| Halal certificate corrected · {file} | صُحّحت شهادة الحلال · {file} | update |
| Halal certificate needs correction · {file} | شهادة الحلال بحاجة إلى تصحيح · {file} | correction, update |
| Halal certificate sent back to {name} · {file} | إعادة شهادة الحلال إلى {name} للتصحيح · {file} | notice only |
| Halal certificate submitted · {file} | قُدّمت شهادة الحلال · {file} | received |
| Health certificate corrected · {file} | صُحّحت الشهادة الصحية · {file} | update |
| Health certificate needs correction · {file} | الشهادة الصحية بحاجة إلى تصحيح · {file} | correction, update |
| Health certificate sent back to {name} · {file} | إعادة الشهادة الصحية إلى {name} للتصحيح · {file} | notice only |
| Health certificate submitted · {file} | قُدّمت الشهادة الصحية · {file} | received |
| How the goods travel · {file} | طريقة نقل البضاعة · {file} | update |
| Import ban lifted: {name} circular {name}-{ref} · {file} | رُفع حظر الاستيراد: تعميم {name} {name}-{ref} · {file} | update |
| Import ban lifted: {name} circular {ref} · {file} | رُفع حظر الاستيراد: تعميم {name} {ref} · {file} | update |
| Import ban on the goods: {name} circular {name}-{ref} · {file} | حظر الاستيراد على البضاعة: تعميم {name} {name}-{ref} · {file} | update |
| Import ban on the goods: {name} circular {ref} · {file} | حظر الاستيراد على البضاعة: تعميم {name} {ref} · {file} | update |
| Import permit needs correction · {file} | إذن الاستيراد بحاجة إلى تصحيح · {file} | correction |
| Inspection certificate submitted · {file} | قُدّمت شهادة الفحص · {file} | received |
| Insurance certificate corrected · {file} | صُحّحت شهادة التأمين · {file} | update |
| Insurance certificate needs correction · {file} | شهادة التأمين بحاجة إلى تصحيح · {file} | correction |
| Insurance certificate submitted · {file} | قُدّمت شهادة التأمين · {file} | received |
| Invoice sent back to {name} · {file} | إعادة الفاتورة إلى {name} للتصحيح · {file} | notice only |
| Kuwait Fire Force (KFF): Released · {file} | قوة الإطفاء العام: أُفرج عنها · {file} | update |
| Kuwait Petroleum Corporation (KPC): Released · {file} | مؤسسة البترول الكويتية: أُفرج عنها · {file} | update |
| Letter of credit {ref} issued by {name} · {file} | أصدر {name} الاعتماد {ref} · {file} | update |
| Letter of credit {ref} stands · {file} | الاعتماد {ref} قائم · {file} | decision |
| Master's report on live animals submitted · {file} | قُدّم تقرير الربان عن الحيوانات الحية · {file} | notice only |
| Message from {name} · {file} | رسالة من {name} · {file} | message |
| Ministry of Commerce and Industry (MOCI): Released · {file} | وزارة التجارة والصناعة: أُفرج عنها · {file} | update |
| Ministry of Communications: Released · {file} | وزارة المواصلات: أُفرج عنها · {file} | update |
| Ministry of Defence: Released · {file} | وزارة الدفاع: أُفرج عنها · {file} | update |
| Ministry of Health (MOH): Released to the licensed warehouse · {file} | وزارة الصحة: أُفرج عنها إلى المستودع المرخص · {file} | update |
| Ministry of Information: Released · {file} | وزارة الإعلام: أُفرج عنها · {file} | update |
| Ministry of Interior (MOI): Released · {file} | وزارة الداخلية: أُفرج عنها · {file} | update |
| Multimodal bill of lading submitted · {file} | قُدّم سند الشحن متعدد الوسائط · {file} | received |
| National Council for Culture, Arts and Letters (NCCAL): Released · {file} | المجلس الوطني للثقافة والفنون والآداب: أُفرج عنها · {file} | update |
| New dates · {file} | مواعيد جديدة · {file} | update |
| Original bill of lading handed in · {file} | سُلّم أصل سند الشحن · {file} | update |
| Packing list added · {file} | أُضيفت قائمة التعبئة · {file} | received |
| Packing list corrected · {file} | صُحّحت قائمة التعبئة · {file} | update |
| Packing list needs correction · {file} | قائمة التعبئة بحاجة إلى تصحيح · {file} | correction, update |
| Packing list sent back to {name} · {file} | إعادة قائمة التعبئة إلى {name} للتصحيح · {file} | notice only |
| Packing list submitted · {file} | قُدّمت قائمة التعبئة · {file} | received |
| Paper originals asked · {file} | طُلبت أصول ورقية · {file} | bank |
| Permitted to circulate · {file} | صُرّح بتداولها · {file} | update |
| Physical examination · {file} | المعاينة · {file} | decision |
| Phytosanitary certificate corrected · {file} | صُحّحت شهادة الصحة النباتية · {file} | update |
| Phytosanitary certificate needs correction · {file} | شهادة الصحة النباتية بحاجة إلى تصحيح · {file} | correction, update |
| Phytosanitary certificate sent back to {name} · {file} | إعادة شهادة الصحة النباتية إلى {name} للتصحيح · {file} | notice only |
| Phytosanitary certificate submitted · {file} | قُدّمت شهادة الصحة النباتية · {file} | received |
| Precautionary measure lifted: {name} circular {name}-{ref} · {file} | رُفع الإجراء الاحترازي: تعميم {name} {name}-{ref} · {file} | update |
| Precautionary measure lifted: {name} circular {ref} · {file} | رُفع الإجراء الاحترازي: تعميم {name} {ref} · {file} | update |
| Precautionary measure on the goods: {name} circular {name}-{ref} · {file} | الإجراء الاحترازي على البضاعة: تعميم {name} {name}-{ref} · {file} | update |
| Precautionary measure on the goods: {name} circular {ref} · {file} | الإجراء الاحترازي على البضاعة: تعميم {name} {ref} · {file} | update |
| Proforma invoice (no commercial value) corrected · {file} | صُحّحت فاتورة مبدئية (بدون قيمة تجارية) · {file} | update |
| Proforma invoice (no commercial value) needs correction · {file} | فاتورة مبدئية (بدون قيمة تجارية) بحاجة إلى تصحيح · {file} | update |
| Proforma invoice (no commercial value) submitted · {file} | قُدّمت فاتورة مبدئية (بدون قيمة تجارية) · {file} | received |
| Proforma invoice added · {file} | أُضيفت الفاتورة المبدئية · {file} | received |
| Proforma invoice corrected · {file} | صُحّحت الفاتورة المبدئية · {file} | update |
| Proforma invoice sent back to {name} · {file} | إعادة الفاتورة المبدئية إلى {name} للتصحيح · {file} | notice only |
| Proforma invoice submitted · {file} | قُدّمت الفاتورة المبدئية · {file} | received |
| Public Authority for Agriculture Affairs and Fish Resources (PAAF): Released · {file} | الهيئة العامة لشئون الزراعة والثروة السمكية: أُفرج عنها · {file} | update |
| Re-export declared · {file} | بيان إعادة التصدير · {file} | update |
| Release request needs correction · {file} | طلب الإفراج بحاجة إلى تصحيح · {file} | correction |
| Reviewed by customs before arrival · {file} | راجعته {name} قبل الوصول · {file} | notice only |
| Road consignment note (CMR) corrected · {file} | صُحّح سند النقل البري (CMR) · {file} | update |
| Road consignment note (CMR) needs correction · {file} | سند النقل البري (CMR) بحاجة إلى تصحيح · {file} | update |
| Road consignment note (CMR) submitted · {file} | قُدّم سند النقل البري (CMR) · {file} | received |
| Road consignment note sent back to {name} · {file} | إعادة سند النقل البري إلى {name} للتصحيح · {file} | notice only |
| Safety data sheet (SDS) submitted · {file} | قُدّمت صحيفة بيانات السلامة · {file} | notice only |
| Sea waybill corrected · {file} | صُحّح مستند الشحن البحري غير القابل للتداول · {file} | update |
| Sea waybill needs correction · {file} | مستند الشحن البحري بحاجة إلى تصحيح · {file} | correction, update |
| Sea waybill sent back to {name} · {file} | إعادة مستند الشحن البحري إلى {name} للتصحيح · {file} | notice only |
| Sea waybill submitted · {file} | قُدّم مستند الشحن البحري غير القابل للتداول · {file} | received |
| Sea waybill: {name} sends it · {file} | مستند الشحن البحري غير القابل للتداول: يرسلها {name} · {file} | notice only |
| Technical inspection report (KUCAS) submitted · {file} | قُدّم تقرير الفحص الفني (KUCAS) · {file} | received |
| Temperature records corrected · {file} | صُحّحت سجلات درجات الحرارة · {file} | update |
| Temperature records sent back to {name} · {file} | إعادة سجلات الحرارة إلى {name} للتصحيح · {file} | notice only |
| Temperature records submitted · {file} | قُدّمت سجلات درجات الحرارة · {file} | received |
| The air waybill consigns the goods to {name} · {file} | يذكر وثيقة الشحن الجوي {name} مرسلاً إليه البضاعة · {file} | update |
| The draft for USD {n}{ref} falls due on {date} · {file} | تستحق الكمبيالة بمبلغ USD {n}{ref} في {date} · {file} | reminder |
| The draft for USD {ref} falls due on {date} · {file} | تستحق الكمبيالة بمبلغ USD {ref} في {date} · {file} | reminder |
| The road consignment note consigns the goods to {name} · {file} | يذكر سند النقل البري {name} مرسلاً إليه البضاعة · {file} | update |
| The sea waybill consigns the goods to {name} · {file} | يذكر مستند الشحن البحري {name} مرسلاً إليه البضاعة · {file} | update |
| Veterinary certificate submitted · {file} | قُدّمت الشهادة البيطرية · {file} | notice only |
| Weight certificate added · {file} | أُضيفت شهادة الوزن · {file} | received |
| Weight certificate submitted · {file} | قُدّمت شهادة الوزن · {file} | received |
| You hold the eBL · {file} | لديكم سند الشحن الإلكتروني · {file} | bank, ebl |

## To the importer's bank (57)

| English | Arabic | E-mail |
|---|---|---|
| {name} accepted amendment {n} · {file} | قبلت {name} التعديل {n} · {file} | update |
| {name} agrees to cancel letter of credit {ref} · {file} | يوافق المورد {name} على إلغاء الاعتماد {ref} · {file} | decision |
| {name} asks for an amendment to the letter of credit · {file} | {name} تطلب تعديل الاعتماد المستندي · {file} | correction |
| {name} asks you for the letter of credit, against proforma invoice {ref} · {file} | {name} تطلب منكم الاعتماد المستندي، مقابل الفاتورة المبدئية {ref} · {file} | bank |
| {name} asks you to cancel letter of credit {ref} · {file} | {name} تطلب إلغاء الاعتماد {ref} · {file} | update |
| {name} asks you to finance the goods · {file} | تطلب منكم {name} تمويل البضاعة · {file} | update |
| {name} doesn't waive the discrepancies · {file} | لا يتنازل المستورد {name} عن أوجه عدم المطابقة · {file} | bank_act, decision |
| {name} keeps letter of credit {ref} · {file} | يُبقي المورد {name} الاعتماد {ref} · {file} | decision |
| {name} marked the accepted draft paid · {file} | علّم المستورد {name} الكمبيالة المقبولة مسدّدة · {file} | bank_act |
| {name} marked the draft accepted · {file} | علّم المستورد {name} الكمبيالة مقبولة · {file} | bank_act |
| {name} marked your request {ref} as paid · {file} | علّم المستورد {name} طلبكم {ref} مسدّداً · {file} | bank_act |
| {name} marked your request {ref} as settled · {file} | علّم المستورد {name} طلبكم {ref} مسوّى · {file} | bank_act |
| {name} names you as its bank for the collection · {file} | {name} تسمّيكم بنكاً للتحصيل · {file} | collection_asked |
| {name} refuses the documents · {file} | يرفض المستورد {name} المستندات · {file} | bank_act |
| {name} refuses to accept the draft · {file} | يرفض المستورد {name} قبول الكمبيالة · {file} | bank_act |
| {name} rejected amendment {n} · {file} | رفضت {name} التعديل {n} · {file} | update |
| {name} returned your shipping guarantee · {file} | أعاد المستورد {name} ضمانكم الملاحي · {file} | update |
| {name} sent the {name} contract you asked for · {file} | أرسل المستورد {name} ما طلبتموه: عقد البيع · {file} | bank |
| {name} sent the insurance policy you asked for · {file} | أرسلت {name} وثيقة التأمين الذي طلبتموه · {file} | bank |
| {name} sent the originals · {file} | أرسل المورد {name} الأصول · {file} | bank_act, update |
| {name} sent the originals you advised of · {file} | أرسل المورد {name} الأصول التي أبلغتم عنها · {file} | bank_act |
| {name} sent the purchase order you asked for · {file} | أرسلت {name} أمر الشراء الذي طلبتموه · {file} | bank |
| {name} sent the sales contract you asked for · {file} | أرسل المستورد {name} ما طلبتموه: عقد البيع · {file} | bank |
| {name} sent you {n} documents · {file} | أرسل المستورد {name} إليكم مستندين · {file} | bank, released |
| {name} sent you the air waybill · {file} | أرسل المستورد {name} إليكم وثيقة الشحن الجوي · {file} | bank, released |
| {name} sent you the bill of lading · {file} | أرسل المستورد {name} إليكم سند الشحن · {file} | bank, released |
| {name} sent you the corrected air waybill · {file} | أرسل المستورد {name} إليكم وثيقة الشحن الجوي بعد تصحيحها · {file} | bank, released |
| {name} sent you the corrected bill of lading · {file} | أرسل المستورد {name} إليكم سند الشحن بعد تصحيحه · {file} | bank, released |
| {name} sent you the corrected proforma invoice · {file} | أرسل المستورد {name} إليكم الفاتورة المبدئية بعد تصحيحها · {file} | bank |
| {name} sent you the corrected road consignment note (CMR) · {file} | أرسل المستورد {name} إليكم سند النقل البري (CMR) بعد تصحيحه · {file} | bank, released |
| {name} sent you the corrected sea waybill · {file} | أرسل المستورد {name} إليكم مستند الشحن البحري غير القابل للتداول بعد تصحيحه · {file} | bank, released |
| {name} sent you the proforma invoice · {file} | أرسل المستورد {name} إليكم الفاتورة المبدئية · {file} | bank |
| {name} sent you the road consignment note (CMR) · {file} | أرسل المستورد {name} إليكم سند النقل البري (CMR) · {file} | bank, released |
| {name} sent you the sea waybill · {file} | أرسل المستورد {name} إليكم مستند الشحن البحري غير القابل للتداول · {file} | bank, released |
| {name} waives the discrepancies · {file} | يتنازل المستورد {name} عن أوجه عدم المطابقة · {file} | bank_act, decision |
| {name} won't pay the accepted draft when it falls due · {file} | لن يسدّد المستورد {name} الكمبيالة المقبولة عند استحقاقها · {file} | bank_act |
| {name}: have the accepted draft protested and return it · {file} | {name}: الاحتجاج على الكمبيالة المقبولة وإعادتها · {file} | bank_act |
| {name}: have the draft protested and return the documents · {file} | {name}: الاحتجاج على الكمبيالة وإعادة المستندات · {file} | bank_act |
| {name}: hold the accepted draft while the importer may still pay it · {file} | {name}: الاحتفاظ بالكمبيالة المقبولة ما دام المستورد قد يسدّدها · {file} | bank_act |
| {name}: hold the documents while the importer may still pay · {file} | {name}: الاحتفاظ بالمستندات ما دام المستورد قد يسدّد · {file} | bank_act |
| {name}: keep the goods consigned to it at the seller's disposal · {file} | {name}: الاحتفاظ بالبضاعة المرسلة إليه تحت تصرّف البائع · {file} | bank_act |
| {name}: present the documents again for USD {ref} · {file} | {name}: تقديم المستندات مجدداً بمبلغ USD {ref} · {file} | bank_act |
| {name}: release the documents and the goods consigned to it to Al Rawdah Foods, Kuwait, against payment of USD {ref} · {file} | {name}: الإفراج عن المستندات والبضاعة المرسلة إليه إلى Al Rawdah Foods, Kuwait، مقابل سداد USD {ref} · {file} | bank_act |
| {name}: release the documents and the goods consigned to it to Al Rawdah Foods, Kuwait, free of payment · {file} | {name}: الإفراج عن المستندات والبضاعة المرسلة إليه إلى Al Rawdah Foods, Kuwait، دون سداد · {file} | bank_act |
| {name}: release the documents to Al Rawdah Foods, Kuwait, against payment of USD {ref} · {file} | {name}: الإفراج عن المستندات إلى Al Rawdah Foods, Kuwait، مقابل سداد USD {ref} · {file} | bank_act |
| {name}: release the documents to Al Rawdah Foods, Kuwait, free of payment · {file} | {name}: الإفراج عن المستندات إلى Al Rawdah Foods, Kuwait، دون سداد · {file} | bank_act |
| {name}: release the goods consigned to it to Al Rawdah Foods, Kuwait · {file} | {name}: الإفراج عن البضاعة المرسلة إليه إلى Al Rawdah Foods, Kuwait · {file} | bank_act |
| {name}: return the documents · {file} | {name}: إعادة المستندات · {file} | bank_act |
| Cancelled · {file} | أُلغي · {file} | update |
| Documents presented under the letter of credit · {file} | مستندات مقدّمة بموجب الاعتماد المستندي · {file} | bank_act |
| Documents sent for collection · {file} | مستندات مرسلة للتحصيل · {file} | bank_act |
| eBL switched to paper · {file} | حُوّل سند الشحن الإلكتروني إلى سند ورقي · {file} | bank |
| No instruction on the unpaid documents · {file} | لا تعليمات على المستندات غير المسددة · {file} | bank_act |
| Original bill of lading handed in · {file} | سُلّم أصل سند الشحن · {file} | update |
| Paper originals asked · {file} | طُلبت أصول ورقية · {file} | bank |
| The accepted draft fell due on {date} · {file} | استحقت الكمبيالة المقبولة في {date} · {file} | bank_act |
| You hold the eBL · {file} | لديكم سند الشحن الإلكتروني · {file} | bank, ebl |

## To the line (17)

| English | Arabic | E-mail |
|---|---|---|
| {name} asks you to issue the bill of lading in {name}, and to issue the delivery order once the goods arrive | يطلب {name} إصدار سند الشحن في {name}، وإصدار إذن التسليم عند وصول البضاعة | notice only |
| {name} asks you to issue the bill of lading in {name}, and to issue the delivery order once the goods arrive · {file} | يطلب {name} إصدار سند الشحن في {name}، وإصدار إذن التسليم عند وصول البضاعة · {file} | bill_of_lading |
| {name} declined to clear shipment {file} | اعتذر {name} عن تخليص الشحنة {file} | update |
| {name} sent the original bills of lading back · {file} | أعاد المستورد {name} أصول سند الشحن · {file} | update |
| Amendment asked on bill of lading {ref} | طُلب تعديل سند الشحن {ref} | notice only |
| Amendment asked on bill of lading {ref} · {file} | طُلب تعديل سند الشحن {ref} · {file} | bill_of_lading |
| B/L needs correction · {file} | سند الشحن بحاجة إلى تصحيح · {file} | correction |
| Cancelled · {file} | أُلغي · {file} | update |
| Draft eBL approved · {file} | اعتُمدت مسودة سند الشحن الإلكتروني · {file} | bill_of_lading |
| eBL surrendered to you for delivery · {file} | سُلّم إليكم سند الشحن الإلكتروني لاستلام البضاعة · {file} | ebl |
| eBL switched to paper · {file} | حُوّل سند الشحن الإلكتروني إلى سند ورقي · {file} | bank |
| Paper originals asked · {file} | طُلبت أصول ورقية · {file} | bank |
| Paper originals asked of you · {file} | طُلبت منكم أصول ورقية · {file} | ebl |
| Ready to issue the eBL · {file} | سند الشحن الإلكتروني جاهز للإصدار · {file} | bill_of_lading |
| Sea waybill needs correction · {file} | مستند الشحن البحري بحاجة إلى تصحيح · {file} | correction, update |
| Sea waybill: an amended copy is asked · {file} | مستند الشحن البحري: مطلوب نسخة معدّلة · {file} | correction |
| The goods changed: revise the draft eBL · {file} | تغيّرت البضاعة: عدّلوا مسودة سند الشحن الإلكتروني · {file} | bill_of_lading |

## To the supplier (159)

| English | Arabic | E-mail |
|---|---|---|
| {n} overdue on {file} | مستند متأخر في {file} | reminder |
| {name} agreed to handle the collection · {file} | قبل {name} التحصيل · {file} | update |
| {name} asks for the amended commercial invoice | {name} تطلب نسخة معدّلة من الفاتورة التجارية | notice only |
| {name} asks for the amended commercial invoice · {file} | {name} تطلب نسخة معدّلة من الفاتورة التجارية · {file} | question |
| {name} asks for the technical inspection report (KUCAS) | {name} تطلب تقرير الفحص الفني (KUCAS) | notice only |
| {name} asks for the technical inspection report (KUCAS) · {file} | {name} تطلب تقرير الفحص الفني (KUCAS) · {file} | documents_asked |
| {name} asks to cancel letter of credit {ref} · {file} | {name} يطلب إلغاء الاعتماد {ref} · {file} | update |
| {name} asks you for a document · {file} | يطلب البنك {name} منكم مستنداً · {file} | documents_asked |
| {name} asks you to arrange the customs clearance | يطلب المستورد {name} أن ترتّبوا التخليص الجمركي | notice only |
| {name} asks you to arrange the customs clearance · {file} | يطلب المستورد {name} أن ترتّبوا التخليص الجمركي · {file} | clearance_asked |
| {name} changed its order · {file} | غيّر المستورد {name} طلبه · {file} | order_change |
| {name} corrected the shipment's details · {file} | صحّح المستورد {name} تفاصيل الشحنة · {file} | update |
| {name} couldn't verify your company · {file} | تعذّر على {name} توثيق شركتكم · {file} | verification |
| {name} declined the bill of lading · {file} | اعتذر الخط الملاحي {name} عن سند الشحن · {file} | declined |
| {name} declined the collection · {file} | اعتذر {name} عن التحصيل · {file} | update |
| {name} declined the sea waybill · {file} | اعتذر الخط الملاحي {name} عن مستند الشحن البحري غير القابل للتداول · {file} | declined |
| {name} declined to clear shipment {file} | اعتذر {name} عن تخليص الشحنة {file} | update |
| {name} doesn't waive the discrepancies · {file} | لا يتنازل المستورد {name} عن أوجه عدم المطابقة · {file} | bank_act, decision |
| {name} has your proforma · {file} | وصلت فاتورتكم المبدئية إلى {name} · {file} | documents_asked, update |
| {name} is waiting for {n} document | {name} بانتظار مستند واحد | notice only |
| {name} is waiting for {n} document · {file} | {name} بانتظار مستند واحد · {file} | reminder |
| {name} is waiting for {n} documents | {name} بانتظار مستندين | notice only |
| {name} is waiting for {n} documents · {file} | {name} بانتظار مستندين · {file} | reminder |
| {name} needs {n} document · {file} | {name} تطلب مستنداً واحداً · {file} | documents_asked, update |
| {name} needs {n} document, {n} of them called for by letter of credit {ref} | {name} تطلب مستنداً واحداً، يطلب الاعتماد {ref} {n} منها | notice only |
| {name} needs {n} document, {n} of them called for by letter of credit {ref} · {file} | {name} تطلب مستنداً واحداً، يطلب الاعتماد {ref} {n} منها · {file} | documents_asked |
| {name} needs {n} document, called for by letter of credit {ref} | {name} تطلب مستنداً واحداً، يطلبها الاعتماد {ref} | notice only |
| {name} needs {n} document, called for by letter of credit {ref} · {file} | {name} تطلب مستنداً واحداً، يطلبها الاعتماد {ref} · {file} | documents_asked |
| {name} needs {n} document, under letter of credit {ref} | {name} تطلب مستنداً واحداً، بموجب الاعتماد {ref} | notice only |
| {name} needs {n} document, under letter of credit {ref} · {file} | {name} تطلب مستنداً واحداً، بموجب الاعتماد {ref} · {file} | documents_asked |
| {name} needs {n} documents | {name} تطلب مستندين | notice only |
| {name} needs {n} documents · {file} | {name} تطلب مستندين · {file} | documents_asked |
| {name} needs {n} documents, {n} of them called for by letter of credit {ref} | {name} تطلب {n} مستندات، يطلب الاعتماد {ref} {n} منها | notice only |
| {name} needs {n} documents, {n} of them called for by letter of credit {ref} · {file} | {name} تطلب {n} مستندات، يطلب الاعتماد {ref} {n} منها · {file} | documents_asked |
| {name} needs {n} documents, called for by letter of credit {ref} | {name} تطلب {n} مستندات، يطلبها الاعتماد {ref} | notice only |
| {name} needs {n} documents, called for by letter of credit {ref} · {file} | {name} تطلب {n} مستندات، يطلبها الاعتماد {ref} · {file} | documents_asked, update |
| {name} needs {n} documents, under letter of credit {ref} | {name} تطلب {n} مستندات، بموجب الاعتماد {ref} | notice only |
| {name} needs {n} documents, under letter of credit {ref} · {file} | {name} تطلب {n} مستندات، بموجب الاعتماد {ref} · {file} | documents_asked |
| {name} needs your commercial invoice | {name} تطلب فاتورتكم التجارية | documents_asked |
| {name} needs your commercial invoice · {file} | {name} تطلب فاتورتكم التجارية · {file} | documents_asked |
| {name} needs your proforma invoice | {name} تطلب فاتورتكم المبدئية | notice only |
| {name} needs your proforma invoice · {file} | {name} تطلب فاتورتكم المبدئية · {file} | documents_asked |
| {name} paid against your proforma invoice | دفع المستورد {name} بموجب فاتورتكم المبدئية | notice only |
| {name} paid against your proforma invoice · {file} | دفع المستورد {name} بموجب فاتورتكم المبدئية · {file} | paid |
| {name} received the originals · {file} | تسلّم {name} الأصول · {file} | update |
| {name} received the originals it advised of · {file} | تسلّم {name} الأصول التي أبلغ عنها · {file} | update |
| {name} refused the documents · {file} | رفض {name} المستندات · {file} | correction, presented |
| {name} says it paid · {file} | يذكر المستورد {name} أنه دفع · {file} | update |
| {name} sends the documents for {name} · {file} | يرسل الطرف {name} المستندات عن {name} · {file} | notice only |
| {name} sends you an order | يرسل إليكم المستورد {name} طلباً | notice only |
| {name} sends you an order · {file} | يرسل إليكم المستورد {name} طلباً · {file} | order |
| {name} sent the {named} you asked for · {file} | أرسل المستورد {name} ما طلبتموه: {named} · {file} | update |
| {name} sent the original bills of lading back · {file} | أعاد المستورد {name} أصول سند الشحن · {file} | update |
| {name} sent you the corrected import permit ({name}) · {file} | أرسل المستورد {name} إليكم إذن استيراد (الهيئة العامة للزراعة) بعد تصحيحه · {file} | released |
| {name} sent you the corrected import permit (PAAF) · {file} | أرسل المستورد {name} إليكم إذن استيراد (الهيئة العامة للزراعة) بعد تصحيحه · {file} | released |
| {name} sent you the import permit ({name}) · {file} | أرسل المستورد {name} إليكم إذن استيراد (الهيئة العامة للزراعة) · {file} | released |
| {name} sent you the import permit (PAAF) · {file} | أرسل المستورد {name} إليكم إذن استيراد (الهيئة العامة للزراعة) · {file} | released |
| {name} waives the discrepancies · {file} | يتنازل المستورد {name} عن أوجه عدم المطابقة · {file} | bank_act, decision |
| {name} was removed from {name} · {file} | أُزيلت {name} من {name} · {file} | update |
| {name} withdrew its change to the order · {file} | سحبت {name} التغيير في طلبها · {file} | update |
| {name}: accepted draft protested and returned to you · {file} | {name}: احتُجّ على الكمبيالة المقبولة وأُعيدت إليكم · {file} | update |
| {name}: accepted draft returned to you · {file} | {name}: أُعيدت الكمبيالة المقبولة إليكم · {file} | update |
| {name}: complying presentation, honoured · {file} | {name}: تقديم مطابق، تم الوفاء به · {file} | update |
| {name}: documents not as listed · {file} | {name}: مستندات لم ترد كما في القائمة · {file} | correction |
| {name}: documents released to the importer · {file} | {name}: أُفرج عن المستندات للمستورد · {file} | update |
| {name}: documents returned to the presenter · {file} | {name}: أُعيدت المستندات إلى مقدّمها · {file} | update |
| {name}: documents returned to you · {file} | {name}: أُعيدت المستندات إليكم · {file} | update |
| {name}: draft accepted, documents released to the importer · {file} | {name}: قُبلت الكمبيالة وأُفرج عن المستندات للمستورد · {file} | update |
| {name}: draft not accepted by the importer · {file} | {name}: لم يقبل المستورد الكمبيالة · {file} | decision |
| {name}: draft not paid at maturity · {file} | {name}: لم تُسدَّد الكمبيالة في موعد استحقاقها · {file} | decision, update |
| {name}: draft paid · {file} | {name}: سُدّدت الكمبيالة · {file} | update |
| {name}: draft protested, documents returned to you · {file} | {name}: احتُجّ على الكمبيالة وأُعيدت المستندات إليكم · {file} | update |
| {name}: honoured on the applicant's waiver · {file} | {name}: سُدّدت بناءً على تنازل طالب الاعتماد · {file} | update |
| {name}: not paid by the importer · {file} | {name}: لم يسدّد المستورد · {file} | decision |
| {name}: paid, documents released to the importer · {file} | {name}: سُدّدت وأُفرج عن المستندات للمستورد · {file} | update |
| {name}: presented to the importer for acceptance · {file} | {name}: قُدّمت إلى المستورد للقبول · {file} | update |
| {name}: presented to the importer for payment · {file} | {name}: قُدّمت إلى المستورد للسداد · {file} | update |
| {name}: proceeds remitted to you · {file} | {name}: حُوّلت الحصيلة إليكم · {file} | update |
| {name}: released on your instruction · {file} | {name}: أُفرج عنها بتعليماتكم · {file} | update |
| {name}'s bank: {name} · {file} | بنك {name}: {name} · {file} | update |
| Also needed: Certificate of origin · {file} | مطلوب أيضاً: شهادة المنشأ · {file} | documents_asked |
| Also needed: Health certificate · {file} | مطلوب أيضاً: الشهادة الصحية · {file} | documents_asked |
| Also needed: Inspection certificate · {file} | مطلوب أيضاً: شهادة الفحص · {file} | documents_asked |
| Also needed: invoice {n} · {file} | مطلوب أيضاً: الفاتورة {n} · {file} | notice only |
| Also needed: invoice {n} and its certificate of origin · {file} | مطلوب أيضاً: الفاتورة {n} وشهادة منشئها · {file} | request |
| Also needed: invoice {n} and its GCC certificate of origin · {file} | مطلوب أيضاً: الفاتورة {n} وشهادة المنشأ الخليجية · {file} | request |
| Also needed: invoice {n} and its packing list · {file} | مطلوب أيضاً: الفاتورة {n} وقائمة تعبئتها · {file} | notice only |
| Also needed: invoice {n} its packing list and certificate of origin · {file} | مطلوب أيضاً: الفاتورة {n} وقائمة تعبئتها وشهادة منشئها · {file} | request |
| Also needed: Packing list · {file} | مطلوب أيضاً: قائمة التعبئة · {file} | documents_asked |
| Amendment {n} to letter of credit {ref} | التعديل {n} على الاعتماد {ref} | notice only |
| Amendment {n} to letter of credit {ref} · {file} | التعديل {n} على الاعتماد {ref} · {file} | amendment |
| Amendment {n} to letter of credit {ref}, corrected | التعديل {n} على الاعتماد {ref}، مصحّحاً | notice only |
| Amendment {n} to letter of credit {ref}, corrected · {file} | التعديل {n} على الاعتماد {ref}، مصحّحاً · {file} | amendment |
| Arab certificate of origin (GAFTA) needs correction · {file} | شهادة المنشأ العربية (منطقة التجارة الحرة العربية) بحاجة إلى تصحيح · {file} | correction, update |
| B/L needs correction · {file} | سند الشحن بحاجة إلى تصحيح · {file} | correction |
| Bill of exchange needs correction · {file} | الكمبيالة بحاجة إلى تصحيح · {file} | correction |
| Bill of lading amended · {file} | عُدّلت سند الشحن · {file} | bill_of_lading |
| Cancelled · {file} | أُلغي · {file} | update |
| Certificate of analysis needs correction · {file} | شهادة التحليل بحاجة إلى تصحيح · {file} | correction, update |
| Certificate of origin needs correction · {file} | شهادة المنشأ بحاجة إلى تصحيح · {file} | correction, update |
| Check the draft eBL · {file} | راجعوا مسودة سند الشحن الإلكتروني · {file} | bill_of_lading |
| Codes confirmed · {file} | أُكّدت الرموز · {file} | notice only |
| eBL {ref} from {name} | سند شحن إلكتروني {ref} من {name} | notice only |
| eBL {ref} from {name} · {file} | سند شحن إلكتروني {ref} من {name} · {file} | ebl |
| eBL endorsed · {file} | ظُهّر سند الشحن الإلكتروني · {file} | notice only |
| eBL handed over · {file} | سُلّم سند الشحن الإلكتروني · {file} | notice only |
| eBL issued · {file} | صدر سند الشحن الإلكتروني · {file} | bill_of_lading |
| eBL not taken by WAVE · {file} | لم تقبل WAVE سند الشحن الإلكتروني · {file} | notice only |
| eBL now held on WAVE · {file} | سند الشحن الإلكتروني الآن على WAVE · {file} | notice only |
| eBL returned to you · {file} | أُعيد إليكم سند الشحن الإلكتروني · {file} | ebl |
| eBL surrender accepted · {file} | قُبل تسلّم سند الشحن · {file} | ebl |
| eBL surrendered for delivery · {file} | سُلّم سند الشحن لاستلام البضاعة · {file} | notice only |
| eBL surrendered to {name} · {file} | سُلّم سند الشحن الإلكتروني إلى {name} · {file} | notice only |
| eBL switched to paper · {file} | حُوّل سند الشحن الإلكتروني إلى سند ورقي · {file} | bank |
| First entry declaration needs correction · {file} | بيان منفذ الدخول الأول بحاجة إلى تصحيح · {file} | correction |
| GCC certificate of origin needs correction · {file} | شهادة المنشأ الخليجية بحاجة إلى تصحيح · {file} | correction, update |
| Halal certificate needs correction · {file} | شهادة الحلال بحاجة إلى تصحيح · {file} | correction, update |
| Health certificate needs correction · {file} | الشهادة الصحية بحاجة إلى تصحيح · {file} | correction, update |
| How the goods travel · {file} | طريقة نقل البضاعة · {file} | update |
| Insurance certificate needs correction · {file} | شهادة التأمين بحاجة إلى تصحيح · {file} | correction |
| Invoice needs correction · {file} | الفاتورة بحاجة إلى تصحيح · {file} | correction |
| Letter of credit {ref} stands · {file} | الاعتماد {ref} قائم · {file} | decision |
| Message from {name} · {file} | رسالة من {name} · {file} | message |
| New dates · {file} | مواعيد جديدة · {file} | update |
| No longer needed: Approval from another agency · {file} | لم تعد مطلوبة: موافقة جهة حكومية أخرى · {file} | update |
| No longer needed: Arab certificate of origin (GAFTA) · {file} | لم تعد مطلوبة: شهادة المنشأ العربية (منطقة التجارة الحرة العربية) · {file} | update |
| No longer needed: Certificate of analysis · {file} | لم تعد مطلوبة: شهادة التحليل · {file} | update |
| No longer needed: Certificate of origin · {file} | لم تعد مطلوبة: شهادة المنشأ · {file} | update |
| No longer needed: CITES permit · {file} | لم يعد مطلوباً: تصريح سايتس · {file} | update |
| No longer needed: Exemption from the vehicle age limit (Ministry of Commerce and Industry) · {file} | لم يعد مطلوباً: استثناء من حد عمر المركبة (وزارة التجارة والصناعة) · {file} | update |
| No longer needed: GCC certificate of origin · {file} | لم تعد مطلوبة: شهادة المنشأ الخليجية · {file} | update |
| No longer needed: Gulf type-examination certificate (G-mark) · {file} | لم تعد مطلوبة: شهادة فحص النوع الخليجية (علامة G) · {file} | update |
| No longer needed: Halal certificate · {file} | لم تعد مطلوبة: شهادة الحلال · {file} | update |
| No longer needed: Health certificate · {file} | لم تعد مطلوبة: الشهادة الصحية · {file} | update |
| No longer needed: Import approval (EPA) · {file} | لم تعد مطلوبة: موافقة استيراد (الهيئة العامة للبيئة) · {file} | update |
| No longer needed: Import permit (PAAF) · {file} | لم يعد مطلوباً: إذن استيراد (الهيئة العامة للزراعة) · {file} | update |
| No longer needed: Master's report on live animals · {file} | لم يعد مطلوباً: تقرير الربان عن الحيوانات الحية · {file} | update |
| No longer needed: Packing list · {file} | لم تعد مطلوبة: قائمة التعبئة · {file} | update |
| No longer needed: Phytosanitary certificate · {file} | لم تعد مطلوبة: شهادة الصحة النباتية · {file} | update |
| No longer needed: Release request letter (Ministry of Health) · {file} | لم يعد مطلوباً: كتاب طلب الإفراج (وزارة الصحة) · {file} | update |
| No longer needed: Safety data sheet (SDS) · {file} | لم تعد مطلوبة: صحيفة بيانات السلامة · {file} | update |
| No longer needed: Technical inspection report (KUCAS) · {file} | لم يعد مطلوباً: تقرير الفحص الفني (KUCAS) · {file} | update |
| No longer needed: Temperature records · {file} | لم تعد مطلوبة: سجلات درجات الحرارة · {file} | update |
| No longer needed: Type approval (CITRA) · {file} | لم يعد مطلوباً: اعتماد النوع (هيئة الاتصالات) · {file} | update |
| No longer needed: Undertaking not to dispose (chemicals) · {file} | لم يعد مطلوباً: تعهد بعدم التصرف (المواد الكيميائية) · {file} | update |
| No longer needed: Veterinary certificate · {file} | لم تعد مطلوبة: الشهادة البيطرية · {file} | update |
| Packing list needs correction · {file} | قائمة التعبئة بحاجة إلى تصحيح · {file} | correction, update |
| Paper originals asked · {file} | طُلبت أصول ورقية · {file} | bank |
| Phytosanitary certificate needs correction · {file} | شهادة الصحة النباتية بحاجة إلى تصحيح · {file} | correction, update |
| Proforma invoice needs correction · {file} | الفاتورة المبدئية بحاجة إلى تصحيح · {file} | correction |
| Road consignment note needs correction · {file} | سند النقل البري بحاجة إلى تصحيح · {file} | correction |
| Tell {name} what to do with your unpaid documents · {file} | أبلغوا {name} بما يفعله بمستنداتكم غير المسددة · {file} | reminder |
| The air waybill consigns the goods to {name} · {file} | يذكر وثيقة الشحن الجوي {name} مرسلاً إليه البضاعة · {file} | update |
| The road consignment note consigns the goods to {name} · {file} | يذكر سند النقل البري {name} مرسلاً إليه البضاعة · {file} | update |
| The sea waybill consigns the goods to {name} · {file} | يذكر مستند الشحن البحري {name} مرسلاً إليه البضاعة · {file} | update |
| Your acceptance of the order is now firm · {file} | أصبح قبولكم للطلب نهائياً · {file} | update |
| Your company is verified on {name} · {file} | وُثّقت شركتكم في {name} · {file} | verification |
| Your documents are presented to {name} · {file} | قُدّمت مستنداتكم إلى {name} · {file} | update |
| Your documents are sent for collection to {name} · {file} | أُرسلت مستنداتكم للتحصيل إلى {name} · {file} | update |

## To the supplier's agent (1)

| English | Arabic | E-mail |
|---|---|---|
| {name} asks you to send its documents · {file} | تطلب منكم {name} إرسال مستنداتها · {file} | documents_asked, update |

## To the supplier's bank (15)

| English | Arabic | E-mail |
|---|---|---|
| {name} names you as the bank the credit nominates · {file} | {name} تسمّيكم البنك الذي يسمّيه الاعتماد · {file} | bank |
| {name} received the originals · {file} | تسلّم {name} الأصول · {file} | update |
| {name}: complying presentation, honoured · {file} | {name}: تقديم مطابق، تم الوفاء به · {file} | update |
| {name}: discrepant, refused · {file} | {name}: غير مطابق، مرفوض · {file} | update |
| {name}: draft paid · {file} | {name}: سُدّدت الكمبيالة · {file} | update |
| {name}: honoured on the applicant's waiver · {file} | {name}: سُدّدت بناءً على تنازل طالب الاعتماد · {file} | update |
| {name}: presented to the importer for acceptance · {file} | {name}: قُدّمت إلى المستورد للقبول · {file} | update |
| {name}: presented to the importer for payment · {file} | {name}: قُدّمت إلى المستورد للسداد · {file} | update |
| {name}: proceeds remitted to the seller · {file} | {name}: حُوّلت الحصيلة إلى البائع · {file} | update |
| Cancelled · {file} | أُلغي · {file} | update |
| Documents presented through you under the letter of credit · {file} | مستندات مقدّمة عبركم بموجب الاعتماد المستندي · {file} | update |
| Documents sent for collection through you · {file} | مستندات مرسلة للتحصيل عبركم · {file} | update |
| eBL switched to paper · {file} | حُوّل سند الشحن الإلكتروني إلى سند ورقي · {file} | bank |
| Paper originals asked · {file} | طُلبت أصول ورقية · {file} | bank |
| You hold the eBL · {file} | لديكم سند الشحن الإلكتروني · {file} | bank, ebl |
