# Message catalogue

Every notice and e-mail Sila sends about a file, by who is told. Generated from `server/test/spec/messages.json`
(`scripts/messages/merge.mjs`), which every walk is checked against. `{file}`, `{goods}`, `{name}`, `{ref}`, `{date}` and `{n}` stand
for the file's particulars.

## To the agency (3)

| English | Russian | E-mail |
|---|---|---|
| Cancelled · {file} |  | update |
| Filed in the customs system · {file} |  | update |
| New file for you: {goods} |  | notice only |

## To the agent (49)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you to arrange the customs clearance |  | notice only |
| {name} asks you to arrange the customs clearance · {file} |  | clearance_asked |
| {name} asks you to issue the bill of lading in {name}; you also issue the delivery order once the goods arrive |  | notice only |
| {name} asks you to issue the bill of lading in {name}; you also issue the delivery order once the goods arrive · {file} |  | bill_of_lading |
| {name} asks you to send the bill of lading; you also issue the delivery order once the goods arrive |  | notice only |
| {name} asks you to send the bill of lading; you also issue the delivery order once the goods arrive · {file} |  | documents_asked |
| {name} asks you to send the charter party bill of lading; you also issue the delivery order once the goods arrive |  | notice only |
| {name} asks you to send the charter party bill of lading; you also issue the delivery order once the goods arrive · {file} |  | documents_asked |
| {name} asks you to send the sea waybill; you also issue the delivery order once the goods arrive |  | notice only |
| {name} asks you to send the sea waybill; you also issue the delivery order once the goods arrive · {file} |  | documents_asked |
| {name} asks you to send the sea waybill; you also issue the delivery order, now that the goods are in · {file} |  | documents_asked |
| {name} corrected the shipment's details · {file} |  | update |
| {name} declined the order · {file} |  | decision, declined |
| {name} endorsed the bill of lading to {name} · {file} |  | update |
| {name} gave its release to you for {name} · {file} |  | update |
| {name} gave its release to you for Kolos Foods, Russia · {file} |  | update |
| {name} had the bill of lading released by telex · {file} |  | update |
| {name} handed you an original bill of lading · {file} |  | update |
| {name} has the bill of lading released by telex · {file} |  | update |
| {name} is waiting for {n} document |  | notice only |
| {name} is waiting for {n} document · {file} |  | reminder |
| {name} issued a shipping guarantee for {name} · {file} |  | update |
| {name} names you as the airline's cargo agent |  | notice only |
| {name} names you as the airline's cargo agent · {file} |  | documents_asked |
| {name} names you as the forwarder's agent at the airport |  | notice only |
| {name} names you as the forwarder's agent at the airport · {file} |  | documents_asked |
| {name} names you as the forwarder's agent at the port |  | notice only |
| {name} names you as the forwarder's agent at the port · {file} |  | documents_asked |
| {name} names you as the shipping agent |  | notice only |
| {name} names you as the shipping agent · {file} |  | documents_asked |
| {name}'s bank issued a shipping guarantee · {file} |  | update |
| Bill of lading amended · {file} |  | bill_of_lading |
| Cancelled · {file} |  | update |
| Codes confirmed · {file} |  | notice only |
| Delivery order needs correction · {file} |  | correction |
| Draft eBL approved · {file} |  | bill_of_lading |
| eBL endorsed · {file} |  | notice only |
| eBL handed over · {file} |  | notice only |
| eBL not taken by WAVE · {file} |  | notice only |
| eBL now held on WAVE · {file} |  | notice only |
| eBL surrendered to you for delivery · {file} |  | ebl |
| eBL switched to paper · {file} |  | bank |
| eBL transferred · {file} |  | notice only |
| Original bill of lading handed in · {file} |  | update |
| Original bills of lading received · {file} |  | update |
| Paper originals asked · {file} |  | bank |
| Paper originals asked of you · {file} |  | ebl |
| Ready to issue the eBL · {file} |  | bill_of_lading |
| Temperature records needs correction · {file} |  | correction |

## To the asked (1)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you for a document · {file} |  | documents_asked |

## To the bank (1)

| English | Russian | E-mail |
|---|---|---|
| Credit request withdrawn · {file} |  | bank |

## To the broker (198)

| English | Russian | E-mail |
|---|---|---|
| {name} accepted the change to the order · {file} |  | decision |
| {name} accepted the order · {file} |  | update |
| {name} accepted the purchase order |  | notice only |
| {name} accepted the purchase order · {file} |  | update |
| {name} asked {name} for the correction to the air waybill · {file} |  | notice only |
| {name} asked {name} for the correction to the bill of lading · {file} |  | notice only |
| {name} asked {name} for the correction to the rail consignment note (CIM / SMGS) · {file} | Горизонт Трейд попросила компанию {name} исправить документ «железнодорожная накладная (ЦИМ / СМГС)» · {file} | notice only |
| {name} asked {name} for the correction to the road consignment note (CMR) · {file} |  | notice only |
| {name} asked {name} for the correction to the sea waybill · {file} |  | notice only |
| {name} asks · {file} |  | notice only |
| {name} asks for {n} documents |  | notice only |
| {name} asks for {n} documents · {file} |  | question |
| {name} asks for the amended commercial invoice |  | notice only |
| {name} asks for the amended commercial invoice · {file} |  | question |
| {name} asks you to clear shipment {file} |  | appointment_asked |
| {name} contract corrected · {file} |  | update |
| {name} corrected the shipment's details · {file} |  | update |
| {name} declined the bill of lading · {file} |  | declined |
| {name} declined the booking · {file} |  | declined |
| {name} declined the change to the order · {file} |  | decision |
| {name} declined the delivery order · {file} |  | declined |
| {name} declined the order · {file} |  | decision, declined |
| {name} declined the sea waybill · {file} |  | declined |
| {name} gave the shipment to another broker · {file} |  | appointment_answered |
| {name} had the bill of lading released by telex · {file} |  | update |
| {name} is active on {name} again · {file} |  | update |
| {name} is on UN Security Council list · {file} | {name} — в списке Совета Безопасности ООН · {file} | update |
| {name} is suspended on {name} · {file} |  | update |
| {name} marked the goods released by customs · {file} |  | update |
| {name} named you to clear {name}'s shipment on Sila |  | invite_broker |
| {name} recorded goods returned after processing abroad · {file} |  | update |
| {name} recorded re-import · {file} |  | update |
| {name} recorded the charitable and humanitarian aid exemption · {file} |  | update |
| {name} recorded the charter capital contribution exemption · {file} |  | update |
| {name} recorded the defence and security exemption · {file} |  | update |
| {name} recorded the diplomatic exemption · {file} |  | update |
| {name} recorded the VAT exemption for process equipment · {file} |  | update |
| {name} replied · {file} |  | notice only |
| {name} sends the documents for {name} · {file} |  | notice only |
| {name} sent the {named} you asked for · {file} |  | update |
| {name} sent the original bills of lading back · {file} |  | update |
| {name} sent the originals · {file} |  | bank_act, update |
| {name} sent you {n} documents · {file} |  | bank, released |
| {name} sent you the {name} contract · {file} |  | released |
| {name} sent you the {named} · {file} |  | released |
| {name} sent you the air waybill · {file} |  | bank, released |
| {name} sent you the approval from another agency · {file} |  | released |
| {name} sent you the bank transfer confirmation ({ref}) · {file} |  | released |
| {name} sent you the bill of lading · {file} |  | bank, released |
| {name} sent you the certificate of analysis · {file} |  | released |
| {name} sent you the certificate of conformity (EAEU technical regulations) · {file} |  | released |
| {name} sent you the certificate of origin · {file} |  | released |
| {name} sent you the certificate of origin, form {ref} · {file} | Горизонт Трейд направила вам: сертификат о происхождении товара формы СТ-{n} · {file} | released |
| {name} sent you the certificate of origin, form A · {file} |  | released |
| {name} sent you the certificate of origin, form EAE · {file} | Горизонт Трейд направила вам: сертификат о происхождении товара формы EAE · {file} | released |
| {name} sent you the certificate of origin, form EAM · {file} | Горизонт Трейд направила вам: сертификат о происхождении товара формы EAM · {file} | released |
| {name} sent you the certificate of origin, form EAV · {file} | Горизонт Трейд направила вам: сертификат о происхождении товара формы EAV · {file} | released |
| {name} sent you the certificate of state registration ({name}) · {file} |  | released |
| {name} sent you the charter party bill of lading · {file} |  | released |
| {name} sent you the CITES permit · {file} |  | released |
| {name} sent you the commercial invoice · {file} |  | released |
| {name} sent you the contract of carriage · {file} |  | released |
| {name} sent you the corrected {name} contract · {file} |  | released |
| {name} sent you the corrected {named} · {file} |  | released |
| {name} sent you the corrected air waybill · {file} |  | bank, released |
| {name} sent you the corrected approval from another agency · {file} |  | released |
| {name} sent you the corrected bank transfer confirmation ({ref}) · {file} |  | released |
| {name} sent you the corrected bill of lading · {file} |  | bank, released |
| {name} sent you the corrected certificate of analysis · {file} |  | released |
| {name} sent you the corrected certificate of conformity (EAEU technical regulations) · {file} |  | released |
| {name} sent you the corrected certificate of origin · {file} |  | released |
| {name} sent you the corrected certificate of origin, form A · {file} |  | released |
| {name} sent you the corrected certificate of origin, form EAV · {file} |  | released |
| {name} sent you the corrected certificate of state registration ({name}) · {file} |  | released |
| {name} sent you the corrected charter party bill of lading · {file} |  | released |
| {name} sent you the corrected CITES permit · {file} |  | released |
| {name} sent you the corrected commercial invoice · {file} |  | released |
| {name} sent you the corrected declaration of conformity (EAEU technical regulations) · {file} |  | released |
| {name} sent you the corrected electronic bill of lading (eBL) · {file} |  | released |
| {name} sent you the corrected freight invoice · {file} |  | released |
| {name} sent you the corrected halal certificate · {file} |  | released |
| {name} sent you the corrected health certificate · {file} |  | released |
| {name} sent you the corrected import approval ({name}) · {file} |  | released |
| {name} sent you the corrected import approval (EPA) · {file} |  | released |
| {name} sent you the corrected import permit ({name}) · {file} |  | released |
| {name} sent you the corrected import permit (Rosselkhoznadzor) · {file} |  | released |
| {name} sent you the corrected inspection certificate · {file} |  | released |
| {name} sent you the corrected insurance certificate · {file} |  | released |
| {name} sent you the corrected insurance certificate or policy · {file} |  | released |
| {name} sent you the corrected insurance policy · {file} |  | released |
| {name} sent you the corrected master's report on live animals · {file} |  | released |
| {name} sent you the corrected multimodal bill of lading · {file} |  | released |
| {name} sent you the corrected packing list · {file} |  | released |
| {name} sent you the corrected phytosanitary certificate · {file} |  | released |
| {name} sent you the corrected proforma invoice (no commercial value) · {file} |  | released |
| {name} sent you the corrected rail consignment note (CIM / SMGS) · {file} | Горизонт Трейд направила вам исправленный документ: железнодорожная накладная (ЦИМ / СМГС) · {file} | released |
| {name} sent you the corrected registration certificate (medicine or medical device) · {file} |  | released |
| {name} sent you the corrected release request letter ({name}) · {file} |  | released |
| {name} sent you the corrected release request letter (Ministry of Health) · {file} |  | released |
| {name} sent you the corrected road consignment note (CMR) · {file} |  | bank, released |
| {name} sent you the corrected safety data sheet (SDS) · {file} |  | released |
| {name} sent you the corrected sales contract · {file} |  | released |
| {name} sent you the corrected sea waybill · {file} |  | bank, released |
| {name} sent you the corrected temperature records · {file} |  | released |
| {name} sent you the corrected type approval ({name}) · {file} |  | released |
| {name} sent you the corrected type approval (Roskomnadzor) · {file} |  | released |
| {name} sent you the corrected undertaking not to dispose (chemicals) · {file} |  | released |
| {name} sent you the corrected vehicle type approval (ОТТС) or design safety certificate (СБКТС) · {file} |  | released |
| {name} sent you the corrected veterinary certificate · {file} |  | released |
| {name} sent you the corrected weight certificate · {file} |  | released |
| {name} sent you the declaration of conformity (EAEU technical regulations) · {file} |  | released |
| {name} sent you the documents of direct delivery: route, transshipment, through transport document · {file} |  | released |
| {name} sent you the electronic bill of lading (eBL) · {file} |  | released |
| {name} sent you the freight forwarding contract · {file} |  | released |
| {name} sent you the freight invoice · {file} |  | released |
| {name} sent you the halal certificate · {file} |  | released |
| {name} sent you the health certificate · {file} |  | released |
| {name} sent you the import approval ({name}) · {file} |  | released |
| {name} sent you the import approval (EPA) · {file} |  | released |
| {name} sent you the import permit ({name}) · {file} |  | released |
| {name} sent you the import permit (Rosselkhoznadzor) · {file} |  | released |
| {name} sent you the inspection certificate · {file} |  | released |
| {name} sent you the insurance certificate · {file} |  | released |
| {name} sent you the insurance certificate or policy · {file} |  | released |
| {name} sent you the insurance policy · {file} |  | released |
| {name} sent you the master's report on live animals · {file} |  | released |
| {name} sent you the multimodal bill of lading · {file} |  | released |
| {name} sent you the packing list · {file} |  | released |
| {name} sent you the phytosanitary certificate · {file} |  | released |
| {name} sent you the proforma invoice (no commercial value) · {file} |  | released |
| {name} sent you the rail consignment note (CIM / SMGS) · {file} | Горизонт Трейд направила вам: железнодорожная накладная (ЦИМ / СМГС) · {file} | released |
| {name} sent you the registration certificate (medicine or medical device) · {file} |  | released |
| {name} sent you the release request letter ({name}) · {file} |  | released |
| {name} sent you the release request letter (Ministry of Health) · {file} |  | released |
| {name} sent you the road consignment note (CMR) · {file} |  | bank, released |
| {name} sent you the safety data sheet (SDS) · {file} |  | released |
| {name} sent you the sales contract · {file} |  | released |
| {name} sent you the sea waybill · {file} |  | bank, released |
| {name} sent you the temperature records · {file} |  | released |
| {name} sent you the TIR carnet · {file} |  | released |
| {name} sent you the TIR certificate of approval of the vehicle · {file} |  | released |
| {name} sent you the type approval ({name}) · {file} |  | released |
| {name} sent you the type approval (Roskomnadzor) · {file} |  | released |
| {name} sent you the undertaking not to dispose (chemicals) · {file} |  | released |
| {name} sent you the vehicle lease agreement · {file} |  | released |
| {name} sent you the vehicle registration documents · {file} |  | released |
| {name} sent you the vehicle type approval (ОТТС) or design safety certificate (СБКТС) · {file} |  | released |
| {name} sent you the veterinary certificate · {file} |  | released |
| {name} sent you the weight certificate · {file} |  | released |
| {name} shared the {named} with you · {file} |  | received |
| {name} was removed from {name} · {file} |  | update |
| {name}'s bank issued a shipping guarantee · {file} |  | update |
| Antiquity reported · {file} |  | update |
| Arrival moved past the declaration's 30 days · {file} | Прибытие перенесено за 30 дней декларации · {file} | update |
| Bill of lading amended · {file} |  | bill_of_lading |
| Bill of lading: {name} issues it in {name} · {file} |  | notice only |
| Bill of lading: {name} sends it · {file} |  | notice only |
| Cancelled · {file} |  | update |
| Charter party bill of lading: {name} sends it · {file} |  | notice only |
| Customs asks · {file} | Таможня спрашивает · {file} | question |
| Customs replied · {file} | Получен ответ: Таможня · {file} | question |
| Documents needed changed · {file} |  | notice only |
| Duty paid · {file} |  | update |
| eBL endorsed · {file} |  | notice only |
| eBL handed over · {file} |  | notice only |
| eBL not taken by WAVE · {file} |  | notice only |
| eBL now held on WAVE · {file} |  | notice only |
| eBL surrender accepted · {file} |  | ebl |
| eBL surrendered for delivery · {file} |  | notice only |
| eBL surrendered to {name} · {file} |  | notice only |
| eBL switched to paper · {file} |  | bank |
| eBL transferred · {file} |  | notice only |
| Forwarder: {name} sends the transport document · {file} |  | notice only |
| Free to sell · {file} |  | update |
| Goods received · {file} |  | update |
| How the goods travel · {file} |  | update |
| Import ban lifted: {name} act {name}-{ref} · {file} |  | update |
| Import ban lifted: {name} act {ref} · {file} |  | update |
| Import ban on the goods: {name} act {name}-{ref} · {file} |  | update |
| Import ban on the goods: {name} act {ref} · {file} |  | update |
| Message from {name} · {file} |  | message |
| New dates · {file} |  | update |
| New file from {name} |  | notice only |
| New file from {name} · {file} |  | new_file |
| Original bills of lading received · {file} |  | update |
| Paper originals asked · {file} |  | bank |
| Precautionary measure lifted: {name} act {name}-{ref} · {file} |  | update |
| Precautionary measure lifted: {name} act {ref} · {file} |  | update |
| Precautionary measure on the goods: {name} act {name}-{ref} · {file} |  | update |
| Precautionary measure on the goods: {name} act {ref} · {file} |  | update |
| Printed matter deposited · {file} |  | update |
| Ready to declare · {file} |  | ready |
| Sales contract corrected · {file} |  | update |
| Sales contract sent back to {name} · {file} |  | notice only |
| Sea waybill: {name} sends it · {file} |  | notice only |
| Supplier: {name} · {file} |  | notice only |
| The delivery order changed after the declaration was prepared · {file} |  | update |
| The goods arrived: notify customs of their placement · {file} | Товары прибыли: уведомите таможню о размещении · {file} | reminder |

## To the clearance (4)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you to arrange the customs clearance |  | notice only |
| {name} asks you to arrange the customs clearance · {file} |  | clearance_asked |
| {name} declined to clear shipment {file} |  | update |
| Cancelled · {file} |  | update |

## To the customs (27)

| English | Russian | E-mail |
|---|---|---|
| {name} ({name}): Refused · {file} |  | decision |
| {name} ({name}): Released · {file} |  | update |
| {name} ({name}): Released to the licensed warehouse · {file} |  | update |
| {name} ({name}): Released under undertaking, pending the results · {file} |  | decision |
| {name} ({name}): Released under undertaking, pending the tests · {file} |  | decision |
| {name} sent the file to you again · {file} |  | notice only |
| {name} withdrew the file · {file} |  | notice only |
| Another government agency: Released · {file} |  | update |
| Cancelled · {file} |  | update |
| Changed after the review · {file} | Изменено после проверки · {file} | notice only |
| Declaration approved · {file} |  | update |
| Filed in the customs system · {file} |  | update |
| Ministry of Communications: Released · {file} |  | update |
| Ministry of Defence: Released · {file} |  | update |
| Ministry of Information: Released · {file} |  | update |
| Ministry of Interior (MOI): Released · {file} |  | update |
| National Council for Culture, Arts and Letters (NCCAL): Released · {file} |  | update |
| New file sent in |  | notice only |
| Physical examination · {file} |  | decision |
| Re-export declared · {file} |  | update |
| Release recorded · {file} |  | notice only |
| Russia Fire Force (KFF): Released · {file} |  | update |
| Russia Petroleum Corporation (KPC): Released · {file} |  | update |
| The document you asked for is in |  | notice only |
| The document you asked for is in · {file} | Запрошенный вами документ получен · {file} | answered |
| Your question was answered |  | notice only |
| Your question was answered · {file} | На ваш вопрос ответили · {file} | answered |

## To the forwarder (86)

| English | Russian | E-mail |
|---|---|---|
| {n} overdue on {file} | {file}: {n} документов не представлены в срок | reminder |
| {name} adds a point to the correction of the air waybill · {file} |  | correction |
| {name} adds a point to the correction of the bill of lading · {file} |  | correction |
| {name} adds a point to the correction of the rail consignment note (CIM / SMGS) · {file} | Горизонт Трейд добавляет пункт к исправлению документа «железнодорожная накладная (ЦИМ / СМГС)» · {file} | correction |
| {name} adds a point to the correction of the road consignment note (CMR) · {file} |  | correction |
| {name} adds a point to the correction of the sea waybill · {file} |  | correction |
| {name} asks for the contract of carriage · {file} |  | documents_asked |
| {name} asks for the freight forwarding contract · {file} |  | documents_asked |
| {name} asks for the sea bill of lading (sea leg) · {file} | {name} запрашивает документ «морской коносамент (морское плечо)» · {file} | documents_asked |
| {name} asks for the TIR carnet · {file} |  | documents_asked |
| {name} asks for the TIR certificate of approval of the vehicle · {file} |  | documents_asked |
| {name} asks for the vehicle lease agreement · {file} |  | documents_asked |
| {name} asks for the vehicle registration documents · {file} |  | documents_asked |
| {name} asks you to arrange the customs clearance |  | notice only |
| {name} asks you to arrange the customs clearance · {file} |  | clearance_asked |
| {name} confirmed the payment reached its account |  | notice only |
| {name} confirmed the payment reached its account · {file} |  | update |
| {name} corrected the shipment's details · {file} |  | update |
| {name} declined the order · {file} |  | decision, declined |
| {name} declined to clear shipment {file} |  | update |
| {name} endorsed the bill of lading to {name} · {file} |  | update |
| {name} gave its release to you for {name} · {file} |  | update |
| {name} had the bill of lading released by telex · {file} |  | update |
| {name} handed you an original bill of lading · {file} |  | update |
| {name} has the bill of lading released by telex · {file} |  | update |
| {name} is on UN Security Council list · {file} | {name} — в списке Совета Безопасности ООН · {file} | update |
| {name} is suspended on {name} · {file} |  | update |
| {name} is waiting for {n} document |  | notice only |
| {name} is waiting for {n} document · {file} |  | reminder |
| {name} needs {n} document |  | notice only |
| {name} needs {n} document · {file} |  | documents_asked, update |
| {name} needs {n} documents |  | notice only |
| {name} needs {n} documents · {file} |  | documents_asked |
| {name} needs your freight invoice |  | notice only |
| {name} needs your freight invoice · {file} |  | documents_asked |
| {name} sent the {named} you asked for · {file} |  | update |
| {name} sent the original bills of lading back · {file} |  | update |
| {name} sent you {n} documents · {file} |  | bank, released |
| {name} sent you the commercial invoice · {file} |  | released |
| {name} sent you the corrected commercial invoice · {file} |  | released |
| {name} sent you the corrected packing list · {file} |  | released |
| {name} sent you the corrected proforma invoice (no commercial value) · {file} |  | released |
| {name} sent you the packing list · {file} |  | released |
| {name} sent you the proforma invoice (no commercial value) · {file} |  | released |
| {name} shared the {named} with you · {file} |  | received |
| {name} was removed from {name} · {file} |  | update |
| {name}'s bank issued a shipping guarantee · {file} |  | update |
| Air waybill needs correction · {file} |  | correction, update |
| Air waybill: an amended copy is asked · {file} |  | correction |
| Also needed: Documents of direct delivery: route, transshipment, through transport document · {file} |  | documents_asked |
| Amendment asked on bill of lading {ref} |  | notice only |
| Amendment asked on bill of lading {ref} · {file} |  | bill_of_lading |
| B/L needs correction · {file} |  | correction |
| B/L: an amended copy is asked · {file} |  | correction |
| Book the carriage |  | notice only |
| Book the carriage · {file} |  | update |
| Cancelled · {file} |  | update |
| Codes confirmed · {file} |  | notice only |
| Delivery order needs correction · {file} |  | correction |
| Draft eBL approved · {file} |  | bill_of_lading |
| eBL endorsed · {file} |  | notice only |
| eBL handed over · {file} |  | notice only |
| eBL not taken by WAVE · {file} |  | notice only |
| eBL now held on WAVE · {file} |  | notice only |
| eBL surrender accepted · {file} |  | ebl |
| eBL surrendered for delivery · {file} |  | notice only |
| eBL surrendered to you for delivery · {file} |  | ebl |
| eBL switched to paper · {file} |  | bank |
| eBL transferred · {file} |  | notice only |
| Freight invoice needs correction · {file} |  | correction |
| How the goods travel · {file} |  | update |
| New dates · {file} |  | update |
| Original bill of lading handed in · {file} |  | update |
| Original bills of lading received · {file} |  | update |
| Paper originals asked · {file} |  | bank |
| Paper originals asked of you · {file} |  | ebl |
| Rail consignment note needs correction · {file} | Нужно исправить документ «Железнодорожная накладная» · {file} | correction |
| Rail consignment note: an amended copy is asked · {file} | Железнодорожная накладная: запрошена исправленная копия · {file} | correction |
| Ready to issue the eBL · {file} |  | bill_of_lading |
| Road consignment note needs correction · {file} |  | correction |
| Road consignment note: an amended copy is asked · {file} |  | correction |
| Sea waybill needs correction · {file} |  | correction, update |
| Sea waybill: an amended copy is asked · {file} |  | correction |
| Supplier: {name} · {file} |  | notice only |
| Temperature records needs correction · {file} |  | correction |
| The goods changed: revise the draft eBL · {file} |  | bill_of_lading |

## To the forwarder's agent (1)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you to send its documents · {file} |  | documents_asked, update |

## To the importer (291)

| English | Russian | E-mail |
|---|---|---|
| {name} ({name}): Refused · {file} |  | decision |
| {name} ({name}): Released · {file} |  | update |
| {name} ({name}): Released to the licensed warehouse · {file} |  | update |
| {name} ({name}): Released under undertaking, pending the results · {file} |  | decision |
| {name} ({name}): Released under undertaking, pending the tests · {file} |  | decision |
| {name} accepted amendment {n} · {file} |  | update |
| {name} accepted shipment {file} |  | appointment_answered |
| {name} accepted the change to the order · {file} |  | decision |
| {name} accepted the documents as complying · {file} |  | decision |
| {name} accepted the order · {file} |  | update |
| {name} accepted the purchase order |  | notice only |
| {name} accepted the purchase order · {file} |  | update |
| {name} accepted your appointment |  | notice only |
| {name} accepted your appointment · {file} |  | appointment_answered |
| {name} agreed to handle the collection · {file} |  | update |
| {name} agrees to cancel letter of credit {ref} · {file} |  | decision |
| {name} asks · {file} |  | notice only |
| {name} asks for {n} documents |  | notice only |
| {name} asks for {n} documents · {file} |  | question |
| {name} asks for a correction to the air waybill · {file} |  | correction |
| {name} asks for a correction to the bill of lading · {file} |  | correction |
| {name} asks for a correction to the electronic bill of lading (eBL) · {file} |  | correction |
| {name} asks for a correction to the rail consignment note (CIM / SMGS) · {file} | ВЭД Партнер просит исправить документ «железнодорожная накладная (ЦИМ / СМГС)» · {file} | correction |
| {name} asks for a correction to the road consignment note (CMR) · {file} |  | correction |
| {name} asks for a correction to the sea waybill · {file} |  | correction |
| {name} asks for the amended commercial invoice |  | notice only |
| {name} asks for the amended commercial invoice · {file} |  | question |
| {name} asks you for a document · {file} |  | documents_asked |
| {name} asks you for the {name} contract, the purchase order · {file} |  | update |
| {name} asks you for the insurance policy, the sales contract, the purchase order · {file} |  | update |
| {name} asks you for the sales contract, the purchase order · {file} |  | update |
| {name} asks you to accept the draft for USD {n}{ref} · {file} |  | presented |
| {name} asks you to accept the draft for USD {ref} · {file} |  | presented |
| {name} asks you to pay USD {n}{ref} for {name}' documents · {file} |  | presented |
| {name} asks you to pay USD {n}{ref} for {name}'s documents · {file} |  | presented |
| {name} asks you to pay USD {ref} for {name}' documents · {file} |  | presented |
| {name} asks you to pay USD {ref} for {name}'s documents · {file} |  | presented |
| {name} cancelled its shipping guarantee · {file} |  | update |
| {name} confirmed your payment arrived · {file} |  | update |
| {name} contract corrected · {file} |  | update |
| {name} contract needs correction · {file} |  | correction, update |
| {name} couldn't verify {name} |  | notice only |
| {name} couldn't verify {name} · {file} |  | update |
| {name} declined shipment {file} |  | appointment_answered |
| {name} declined the amendment to the letter of credit · {file} |  | decision |
| {name} declined the bill of lading · {file} |  | declined |
| {name} declined the booking · {file} |  | declined |
| {name} declined the change to the order · {file} |  | decision |
| {name} declined the collection · {file} |  | update |
| {name} declined the delivery order · {file} |  | declined |
| {name} declined the letter of credit · {file} |  | update |
| {name} declined the order · {file} |  | decision, declined |
| {name} declined the sea waybill · {file} |  | declined |
| {name} declined your appointment |  | notice only |
| {name} declined your appointment · {file} |  | appointment_answered |
| {name} endorsed the bill of lading to you · {file} |  | update |
| {name} filed the declaration in the customs system · {file} |  | update |
| {name} gave its release to {name} for Kolos Foods, Russia · {file} |  | update |
| {name} gave its release to {name} for you · {file} |  | update |
| {name} gave the carrier its release for Kolos Foods, Russia · {file} |  | update |
| {name} gave the carrier its release for you · {file} |  | update |
| {name} grants the financing · {file} |  | update |
| {name} had the bill of lading released by telex · {file} |  | update |
| {name} honours {name}' documents under the credit: settle EUR {n}{ref} · {file} |  | presented |
| {name} honours {name}' documents under the credit: settle USD {n}{ref} · {file} |  | presented |
| {name} honours {name}' documents under the credit: settle USD {ref} · {file} |  | presented |
| {name} honours {name}' documents under the credit: sign its drawdown request for EUR {n}{ref} · {file} |  | presented |
| {name} honours {name}' documents under the credit: sign its drawdown request for USD {n}{ref} · {file} |  | presented |
| {name} honours {name}' documents under the credit: sign its drawdown request for USD {ref} · {file} |  | presented |
| {name} honours {name}'s documents under the credit: settle EUR {n}{ref} · {file} |  | presented |
| {name} honours {name}'s documents under the credit: settle USD {n}{ref} · {file} |  | presented |
| {name} honours {name}'s documents under the credit: settle USD {ref} · {file} |  | presented |
| {name} honours {name}'s documents under the credit: sign its drawdown request for EUR {n}{ref} · {file} |  | presented |
| {name} honours {name}'s documents under the credit: sign its drawdown request for USD {n}{ref} · {file} |  | presented |
| {name} honours {name}'s documents under the credit: sign its drawdown request for USD {ref} · {file} |  | presented |
| {name} is active on {name} again · {file} |  | update |
| {name} is on UN Security Council list · {file} | {name} — в списке Совета Безопасности ООН · {file} | update |
| {name} is suspended on {name} · {file} |  | update |
| {name} keeps letter of credit {ref} · {file} |  | decision |
| {name} named {name} to clear the shipment |  | notice only |
| {name} named {name} to clear the shipment · {file} |  | broker_named, update |
| {name} opened a file for you: name your supplier |  | notice only |
| {name} opened a file for you: name your supplier · {file} |  | new_file |
| {name} pays for {name}' documents from your import loan: EUR {n}{ref} · {file} |  | presented |
| {name} pays for {name}' documents from your import loan: USD {n}{ref} · {file} |  | presented |
| {name} pays for {name}' documents from your import loan: USD {ref} · {file} |  | presented |
| {name} pays for {name}'s documents from your import loan: EUR {n}{ref} · {file} |  | presented |
| {name} pays for {name}'s documents from your import loan: USD {n}{ref} · {file} |  | presented |
| {name} pays for {name}'s documents from your import loan: USD {ref} · {file} |  | presented |
| {name} presented the documents to {name} · {file} |  | update |
| {name} received the originals · {file} |  | update |
| {name} refused the documents · {file} |  | correction, presented |
| {name} rejected amendment {n} · {file} |  | update |
| {name} released the documents to another party · {file} |  | decision |
| {name} released the documents to you · {file} |  | decision |
| {name} replied · {file} |  | notice only |
| {name} sends the documents for {name} · {file} |  | notice only |
| {name} sent the cancellation of the credit · {file} |  | notice only |
| {name} sent the documents for collection to {name} · {file} |  | update |
| {name} sent the originals · {file} |  | bank_act, update |
| {name} sent the originals to {name} · {file} |  | update |
| {name} took up the documents on your waiver · {file} |  | decision |
| {name} was removed from {name} · {file} |  | update |
| {name}: accepted draft protested and returned to the seller · {file} |  | update |
| {name}: accepted draft returned to the seller · {file} |  | update |
| {name}: documents released to you · {file} |  | update |
| {name}: documents returned to the presenter · {file} |  | update |
| {name}: documents returned to the seller · {file} |  | update |
| {name}: draft accepted, documents released to you · {file} |  | update |
| {name}: draft not accepted by you · {file} |  | update |
| {name}: draft not paid at maturity · {file} |  | decision, update |
| {name}: draft paid · {file} |  | update |
| {name}: draft protested, documents returned to the seller · {file} |  | update |
| {name}: not paid by you · {file} |  | update |
| {name}: paid, documents released to you · {file} |  | update |
| {name}: proceeds remitted to the seller · {file} |  | update |
| {named} submitted · {file} |  | received |
| Air waybill corrected · {file} |  | update |
| Air waybill needs correction · {file} |  | correction, update |
| Air waybill sent back to {name} · {file} |  | notice only |
| Air waybill submitted · {file} |  | received |
| Also needed: Certificate of state registration ({name}) · {file} |  | documents_asked |
| Also needed: Registration certificate (medicine or medical device) · {file} |  | documents_asked |
| Amendment {n} to letter of credit {ref} from {name} · {file} |  | update |
| Another government agency: Released · {file} |  | update |
| Arrival moved past the declaration's 30 days · {file} | Прибытие перенесено за 30 дней декларации · {file} | update |
| B/L sent back to {name} · {file} |  | notice only |
| Beneficiary's certificate submitted · {file} |  | received |
| Bill of exchange corrected · {file} |  | update |
| Bill of exchange submitted · {file} |  | received |
| Bill of lading amended · {file} |  | bill_of_lading |
| Bill of lading corrected · {file} |  | update |
| Bill of lading needs correction · {file} |  | update |
| Bill of lading submitted · {file} |  | received |
| Bill of lading: {name} issues it in {name} · {file} |  | notice only |
| Bill of lading: {name} sends it · {file} |  | notice only |
| Cancelled · {file} |  | update |
| Certificate of analysis corrected · {file} |  | update |
| Certificate of analysis needs correction · {file} |  | correction, update |
| Certificate of analysis sent back to {name} · {file} |  | notice only |
| Certificate of analysis submitted · {file} |  | received |
| Certificate of conformity needs correction · {file} |  | correction, update |
| Certificate of origin corrected · {file} |  | update |
| Certificate of origin needs correction · {file} |  | correction, update |
| Certificate of origin sent back to {name} · {file} |  | notice only |
| Certificate of origin submitted · {file} |  | received |
| Certificate of origin, form {ref} submitted · {file} | Сертификат о происхождении товара формы СТ-{n}: представлено · {file} | received |
| Certificate of origin, form A corrected · {file} |  | update |
| Certificate of origin, form A needs correction · {file} |  | correction, update |
| Certificate of origin, form A sent back to {name} · {file} |  | notice only |
| Certificate of origin, form A submitted · {file} |  | received |
| Certificate of origin, form EAE submitted · {file} | Сертификат о происхождении товара формы EAE: представлено · {file} | notice only |
| Certificate of origin, form EAM submitted · {file} | Сертификат о происхождении товара формы EAM: представлено · {file} | notice only |
| Certificate of origin, form EAV corrected · {file} |  | update |
| Certificate of origin, form EAV submitted · {file} | Сертификат о происхождении товара формы EAV: представлено · {file} | notice only |
| Certificate of state registration needs correction · {file} |  | correction, update |
| Charter party bill of lading submitted · {file} |  | received |
| Charter party bill of lading: {name} sends it · {file} |  | notice only |
| Choose a broker for {file} |  | update |
| CITES permit submitted · {file} |  | notice only |
| Codes confirmed · {file} |  | notice only |
| Commercial invoice corrected · {file} |  | update |
| Commercial invoice needs correction · {file} |  | update |
| Commercial invoice submitted · {file} |  | received |
| Contract of carriage submitted · {file} |  | received |
| Customs asks · {file} | Таможня спрашивает · {file} | question |
| Customs replied · {file} | Получен ответ: Таможня · {file} | question |
| Declaration approved · {file} |  | update |
| Declaration of conformity needs correction · {file} |  | correction, update |
| Delivery order corrected · {file} |  | update |
| Delivery order sent back to {name} · {file} |  | notice only |
| Delivery order submitted · {file} |  | received |
| Documents needed changed · {file} |  | notice only |
| Documents of direct delivery: route, transshipment, through transport document submitted · {file} |  | received |
| eBL {ref} from {name} |  | notice only |
| eBL {ref} from {name} · {file} |  | ebl |
| eBL endorsed · {file} |  | notice only |
| eBL handed over · {file} |  | notice only |
| eBL issued · {file} |  | bill_of_lading |
| eBL not taken by WAVE · {file} |  | notice only |
| eBL now held on WAVE · {file} |  | notice only |
| eBL surrender accepted · {file} |  | ebl |
| eBL surrendered to {name} · {file} |  | notice only |
| eBL switched to paper · {file} |  | bank |
| Filed in the customs system · {file} |  | update |
| First entry declaration sent back to {name} · {file} |  | notice only |
| Forwarder: {name} sends the transport document · {file} |  | notice only |
| Free to sell · {file} |  | update |
| Freight forwarding contract submitted · {file} |  | received |
| Freight invoice corrected · {file} |  | update |
| Freight invoice sent back to {name} · {file} |  | notice only |
| Freight invoice submitted · {file} |  | received |
| Gate pass issued · {file} |  | update |
| Halal certificate corrected · {file} |  | update |
| Halal certificate needs correction · {file} |  | correction, update |
| Halal certificate sent back to {name} · {file} |  | notice only |
| Halal certificate submitted · {file} |  | received |
| Health certificate corrected · {file} |  | update |
| Health certificate needs correction · {file} |  | correction, update |
| Health certificate sent back to {name} · {file} |  | notice only |
| Health certificate submitted · {file} |  | received |
| How the goods travel · {file} |  | update |
| Import ban lifted: {name} act {name}-{ref} · {file} |  | update |
| Import ban lifted: {name} act {ref} · {file} |  | update |
| Import ban on the goods: {name} act {name}-{ref} · {file} |  | update |
| Import ban on the goods: {name} act {ref} · {file} |  | update |
| Import permit needs correction · {file} |  | correction |
| Inspection certificate submitted · {file} |  | received |
| Insurance certificate corrected · {file} |  | update |
| Insurance certificate needs correction · {file} |  | correction |
| Insurance certificate submitted · {file} |  | received |
| Invoice sent back to {name} · {file} |  | notice only |
| Letter of credit {ref} issued by {name} · {file} |  | update |
| Letter of credit {ref} stands · {file} |  | decision |
| Master's report on live animals submitted · {file} |  | notice only |
| Message from {name} · {file} |  | message |
| Ministry of Communications: Released · {file} |  | update |
| Ministry of Defence: Released · {file} |  | update |
| Ministry of Information: Released · {file} |  | update |
| Ministry of Interior (MOI): Released · {file} |  | update |
| Multimodal bill of lading submitted · {file} |  | received |
| National Council for Culture, Arts and Letters (NCCAL): Released · {file} |  | update |
| New dates · {file} |  | update |
| Original bill of lading handed in · {file} |  | update |
| Packing list added · {file} |  | received |
| Packing list corrected · {file} |  | update |
| Packing list needs correction · {file} |  | correction, update |
| Packing list sent back to {name} · {file} |  | notice only |
| Packing list submitted · {file} |  | received |
| Paper originals asked · {file} |  | bank |
| Permitted to circulate · {file} |  | update |
| Physical examination · {file} |  | decision |
| Phytosanitary certificate corrected · {file} |  | update |
| Phytosanitary certificate needs correction · {file} |  | correction, update |
| Phytosanitary certificate sent back to {name} · {file} |  | notice only |
| Phytosanitary certificate submitted · {file} |  | received |
| Precautionary measure lifted: {name} act {name}-{ref} · {file} |  | update |
| Precautionary measure lifted: {name} act {ref} · {file} |  | update |
| Precautionary measure on the goods: {name} act {name}-{ref} · {file} |  | update |
| Precautionary measure on the goods: {name} act {ref} · {file} |  | update |
| Proforma invoice (no commercial value) corrected · {file} |  | update |
| Proforma invoice (no commercial value) needs correction · {file} |  | update |
| Proforma invoice (no commercial value) submitted · {file} |  | received |
| Proforma invoice added · {file} |  | received |
| Proforma invoice corrected · {file} |  | update |
| Proforma invoice sent back to {name} · {file} |  | notice only |
| Proforma invoice submitted · {file} |  | received |
| Rail consignment note (CIM / SMGS) corrected · {file} | Железнодорожная накладная (ЦИМ / СМГС): исправлено · {file} | update |
| Rail consignment note (CIM / SMGS) needs correction · {file} | Нужно исправить документ «Железнодорожная накладная (ЦИМ / СМГС)» · {file} | update |
| Rail consignment note (CIM / SMGS) submitted · {file} | Железнодорожная накладная (ЦИМ / СМГС): представлено · {file} | received |
| Rail consignment note sent back to {name} · {file} | Железнодорожная накладная: возвращено отправителю ({name}) · {file} | notice only |
| Re-export declared · {file} |  | update |
| Registration certificate needs correction · {file} |  | correction, update |
| Release request needs correction · {file} |  | correction |
| Road consignment note (CMR) corrected · {file} |  | update |
| Road consignment note (CMR) needs correction · {file} |  | update |
| Road consignment note (CMR) submitted · {file} |  | received |
| Road consignment note sent back to {name} · {file} |  | notice only |
| Russia Fire Force (KFF): Released · {file} |  | update |
| Russia Petroleum Corporation (KPC): Released · {file} |  | update |
| Safety data sheet (SDS) submitted · {file} |  | notice only |
| Sales contract corrected · {file} |  | update |
| Sales contract needs correction · {file} |  | correction, update |
| Sales contract sent back to {name} · {file} |  | notice only |
| Sea bill of lading (sea leg) submitted · {file} | Представлено: морской коносамент (морское плечо) · {file} | notice only |
| Sea waybill corrected · {file} |  | update |
| Sea waybill needs correction · {file} |  | correction, update |
| Sea waybill sent back to {name} · {file} |  | notice only |
| Sea waybill submitted · {file} |  | received |
| Sea waybill: {name} sends it · {file} |  | notice only |
| Technical inspection report (EAEU conformity) submitted · {file} |  | received |
| Temperature records corrected · {file} |  | update |
| Temperature records sent back to {name} · {file} |  | notice only |
| Temperature records submitted · {file} |  | received |
| The air waybill consigns the goods to {name} · {file} |  | update |
| The draft for USD {n}{ref} falls due on {date} · {file} |  | reminder |
| The draft for USD {ref} falls due on {date} · {file} |  | reminder |
| The rail consignment note consigns the goods to {name} · {file} | По документу «железнодорожная накладная» товары направлены в адрес АКБ «Северный капитал» · {file} | update |
| The road consignment note consigns the goods to {name} · {file} |  | update |
| The sea waybill consigns the goods to {name} · {file} |  | update |
| TIR carnet submitted · {file} |  | received |
| TIR certificate of approval of the vehicle submitted · {file} |  | received |
| Transfer confirmation needs correction · {file} |  | correction |
| Vehicle lease agreement submitted · {file} | Представлено: договор аренды транспортного средства · {file} | received |
| Vehicle registration documents submitted · {file} |  | received |
| Vehicle type approval needs correction · {file} |  | correction, update |
| Veterinary certificate needs correction · {file} |  | correction, update |
| Veterinary certificate submitted · {file} |  | received |
| Weight certificate added · {file} |  | received |
| Weight certificate submitted · {file} |  | received |
| You hold the eBL · {file} |  | bank, ebl |

## To the importer's bank (57)

| English | Russian | E-mail |
|---|---|---|
| {name} accepted amendment {n} · {file} |  | update |
| {name} agrees to cancel letter of credit {ref} · {file} |  | decision |
| {name} asks for an amendment to the letter of credit · {file} |  | correction |
| {name} asks you for the letter of credit, against proforma invoice {ref} · {file} |  | bank |
| {name} asks you to cancel letter of credit {ref} · {file} |  | update |
| {name} asks you to finance the goods · {file} |  | update |
| {name} doesn't waive the discrepancies · {file} |  | bank_act, decision |
| {name} keeps letter of credit {ref} · {file} |  | decision |
| {name} marked the accepted draft paid · {file} |  | bank_act |
| {name} marked the draft accepted · {file} |  | bank_act |
| {name} marked your request {ref} as paid · {file} |  | bank_act |
| {name} marked your request {ref} as settled · {file} |  | bank_act |
| {name} names you as its bank for the collection · {file} |  | collection_asked |
| {name} refuses the documents · {file} |  | bank_act |
| {name} refuses to accept the draft · {file} |  | bank_act |
| {name} rejected amendment {n} · {file} |  | update |
| {name} returned your shipping guarantee · {file} |  | update |
| {name} sent the {name} contract you asked for · {file} |  | bank |
| {name} sent the insurance policy you asked for · {file} |  | bank |
| {name} sent the originals · {file} |  | bank_act, update |
| {name} sent the originals you advised of · {file} |  | bank_act |
| {name} sent the purchase order you asked for · {file} |  | bank |
| {name} sent the sales contract you asked for · {file} |  | bank |
| {name} sent you {n} documents · {file} |  | bank, released |
| {name} sent you the air waybill · {file} |  | bank, released |
| {name} sent you the bill of lading · {file} |  | bank, released |
| {name} sent you the corrected air waybill · {file} |  | bank, released |
| {name} sent you the corrected bill of lading · {file} |  | bank, released |
| {name} sent you the corrected proforma invoice · {file} |  | bank |
| {name} sent you the corrected road consignment note (CMR) · {file} |  | bank, released |
| {name} sent you the corrected sea waybill · {file} |  | bank, released |
| {name} sent you the proforma invoice · {file} |  | bank |
| {name} sent you the road consignment note (CMR) · {file} |  | bank, released |
| {name} sent you the sea waybill · {file} |  | bank, released |
| {name} waives the discrepancies · {file} |  | bank_act, decision |
| {name} won't pay the accepted draft when it falls due · {file} |  | bank_act |
| {name}: have the accepted draft protested and return it · {file} |  | bank_act |
| {name}: have the draft protested and return the documents · {file} |  | bank_act |
| {name}: hold the accepted draft while the importer may still pay it · {file} |  | bank_act |
| {name}: hold the documents while the importer may still pay · {file} |  | bank_act |
| {name}: keep the goods consigned to it at the seller's disposal · {file} |  | bank_act |
| {name}: present the documents again for USD {ref} · {file} |  | bank_act |
| {name}: release the documents and the goods consigned to it to Kolos Foods, Russia, against payment of USD {ref} · {file} |  | bank_act |
| {name}: release the documents and the goods consigned to it to Kolos Foods, Russia, free of payment · {file} |  | bank_act |
| {name}: release the documents to Kolos Foods, Russia, against payment of USD {ref} · {file} |  | bank_act |
| {name}: release the documents to Kolos Foods, Russia, free of payment · {file} |  | bank_act |
| {name}: release the goods consigned to it to Kolos Foods, Russia · {file} |  | bank_act |
| {name}: return the documents · {file} |  | bank_act |
| Cancelled · {file} |  | update |
| Documents presented under the letter of credit · {file} |  | bank_act |
| Documents sent for collection · {file} |  | bank_act |
| eBL switched to paper · {file} |  | bank |
| No instruction on the unpaid documents · {file} |  | bank_act |
| Original bill of lading handed in · {file} |  | update |
| Paper originals asked · {file} |  | bank |
| The accepted draft fell due on {date} · {file} |  | bank_act |
| You hold the eBL · {file} |  | bank, ebl |

## To the line (17)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you to issue the bill of lading in {name}; you also issue the delivery order once the goods arrive |  | notice only |
| {name} asks you to issue the bill of lading in {name}; you also issue the delivery order once the goods arrive · {file} |  | bill_of_lading |
| {name} declined to clear shipment {file} |  | update |
| {name} sent the original bills of lading back · {file} |  | update |
| Amendment asked on bill of lading {ref} |  | notice only |
| Amendment asked on bill of lading {ref} · {file} |  | bill_of_lading |
| B/L needs correction · {file} |  | correction |
| Cancelled · {file} |  | update |
| Draft eBL approved · {file} |  | bill_of_lading |
| eBL surrendered to you for delivery · {file} |  | ebl |
| eBL switched to paper · {file} |  | bank |
| Paper originals asked · {file} |  | bank |
| Paper originals asked of you · {file} |  | ebl |
| Ready to issue the eBL · {file} |  | bill_of_lading |
| Sea waybill needs correction · {file} |  | correction, update |
| Sea waybill: an amended copy is asked · {file} |  | correction |
| The goods changed: revise the draft eBL · {file} |  | bill_of_lading |

## To the supplier (169)

| English | Russian | E-mail |
|---|---|---|
| {n} overdue on {file} | {file}: {n} документов не представлены в срок | reminder |
| {name} adds a point to the correction of the rail consignment note (CIM / SMGS) · {file} | Горизонт Трейд добавляет пункт к исправлению документа «железнодорожная накладная (ЦИМ / СМГС)» · {file} | correction |
| {name} agreed to handle the collection · {file} |  | update |
| {name} asks for the amended commercial invoice |  | notice only |
| {name} asks for the amended commercial invoice · {file} |  | question |
| {name} asks to cancel letter of credit {ref} · {file} |  | update |
| {name} asks you for a document · {file} |  | documents_asked |
| {name} asks you to arrange the customs clearance |  | notice only |
| {name} asks you to arrange the customs clearance · {file} |  | clearance_asked |
| {name} changed its order · {file} |  | order_change |
| {name} corrected the shipment's details · {file} |  | update |
| {name} couldn't verify your company · {file} |  | verification |
| {name} declined the bill of lading · {file} |  | declined |
| {name} declined the collection · {file} |  | update |
| {name} declined the sea waybill · {file} |  | declined |
| {name} declined to clear shipment {file} |  | update |
| {name} doesn't waive the discrepancies · {file} |  | bank_act, decision |
| {name} has your proforma · {file} |  | documents_asked, update |
| {name} is waiting for {n} document |  | notice only |
| {name} is waiting for {n} document · {file} |  | reminder |
| {name} is waiting for {n} documents |  | notice only |
| {name} is waiting for {n} documents · {file} |  | reminder |
| {name} needs {n} document · {file} |  | documents_asked, update |
| {name} needs {n} document, {n} of them called for by letter of credit {ref} |  | notice only |
| {name} needs {n} document, {n} of them called for by letter of credit {ref} · {file} |  | documents_asked |
| {name} needs {n} document, called for by letter of credit {ref} |  | notice only |
| {name} needs {n} document, called for by letter of credit {ref} · {file} |  | documents_asked |
| {name} needs {n} document, under letter of credit {ref} |  | notice only |
| {name} needs {n} document, under letter of credit {ref} · {file} |  | documents_asked |
| {name} needs {n} documents |  | notice only |
| {name} needs {n} documents · {file} |  | documents_asked |
| {name} needs {n} documents, {n} of them called for by letter of credit {ref} |  | notice only |
| {name} needs {n} documents, {n} of them called for by letter of credit {ref} · {file} |  | documents_asked, update |
| {name} needs {n} documents, called for by letter of credit {ref} |  | notice only |
| {name} needs {n} documents, called for by letter of credit {ref} · {file} |  | documents_asked, update |
| {name} needs {n} documents, under letter of credit {ref} |  | notice only |
| {name} needs {n} documents, under letter of credit {ref} · {file} |  | documents_asked |
| {name} needs your commercial invoice |  | documents_asked |
| {name} needs your commercial invoice · {file} |  | documents_asked |
| {name} needs your proforma invoice |  | notice only |
| {name} needs your proforma invoice · {file} |  | documents_asked |
| {name} paid against your proforma invoice |  | notice only |
| {name} paid against your proforma invoice · {file} |  | paid |
| {name} received the originals · {file} |  | update |
| {name} received the originals it advised of · {file} |  | update |
| {name} refused the documents · {file} |  | correction, presented |
| {name} says it paid · {file} |  | update |
| {name} sends the documents for {name} · {file} |  | notice only |
| {name} sends you an order |  | notice only |
| {name} sends you an order · {file} |  | order |
| {name} sent the {named} you asked for · {file} |  | update |
| {name} sent the original bills of lading back · {file} |  | update |
| {name} sent you the corrected import permit ({name}) · {file} |  | released |
| {name} sent you the corrected import permit (Rosselkhoznadzor) · {file} |  | released |
| {name} sent you the import permit ({name}) · {file} |  | released |
| {name} sent you the import permit (Rosselkhoznadzor) · {file} |  | released |
| {name} waives the discrepancies · {file} |  | bank_act, decision |
| {name} was removed from {name} · {file} |  | update |
| {name} withdrew its change to the order · {file} |  | update |
| {name}: accepted draft protested and returned to you · {file} |  | update |
| {name}: accepted draft returned to you · {file} |  | update |
| {name}: complying presentation, honoured · {file} |  | update |
| {name}: documents not as listed · {file} |  | correction |
| {name}: documents released to the importer · {file} |  | update |
| {name}: documents returned to the presenter · {file} |  | update |
| {name}: documents returned to you · {file} |  | update |
| {name}: draft accepted, documents released to the importer · {file} |  | update |
| {name}: draft not accepted by the importer · {file} |  | decision |
| {name}: draft not paid at maturity · {file} |  | decision, update |
| {name}: draft paid · {file} |  | update |
| {name}: draft protested, documents returned to you · {file} |  | update |
| {name}: honoured on the applicant's waiver · {file} |  | update |
| {name}: not paid by the importer · {file} |  | decision |
| {name}: paid, documents released to the importer · {file} |  | update |
| {name}: presented to the importer for acceptance · {file} |  | update |
| {name}: presented to the importer for payment · {file} |  | update |
| {name}: proceeds remitted to you · {file} |  | update |
| {name}: released on your instruction · {file} |  | update |
| {name}'s bank: {name} · {file} |  | update |
| Also asked under the letter of credit: Certificate of origin · {file} |  | documents_asked |
| Also needed: Certificate of origin · {file} |  | documents_asked |
| Also needed: Certificate of origin, form {ref} · {file} | Требуется также: Сертификат о происхождении товара формы СТ-{n} · {file} | documents_asked |
| Also needed: Certificate of origin, form A · {file} |  | documents_asked |
| Also needed: Certificate of origin, form EAV · {file} |  | documents_asked |
| Also needed: Declaration of origin · {file} | Требуется также: Декларация о происхождении товара · {file} | documents_asked |
| Also needed: Health certificate · {file} |  | documents_asked |
| Also needed: Inspection certificate · {file} |  | documents_asked |
| Also needed: invoice {n} · {file} |  | notice only |
| Also needed: invoice {n} and its certificate of origin · {file} |  | request |
| Also needed: invoice {n} and its certificate of origin, form A · {file} |  | request |
| Also needed: invoice {n} and its packing list · {file} |  | notice only |
| Also needed: invoice {n} its packing list and certificate of origin · {file} |  | request |
| Also needed: invoice {n} its packing list and certificate of origin, form A · {file} |  | request |
| Also needed: Packing list · {file} |  | documents_asked |
| Amendment {n} to letter of credit {ref} |  | notice only |
| Amendment {n} to letter of credit {ref} · {file} |  | amendment |
| Amendment {n} to letter of credit {ref}, corrected |  | notice only |
| Amendment {n} to letter of credit {ref}, corrected · {file} |  | amendment |
| B/L needs correction · {file} |  | correction |
| Bill of exchange needs correction · {file} |  | correction |
| Bill of lading amended · {file} |  | bill_of_lading |
| Cancelled · {file} |  | update |
| Certificate of analysis needs correction · {file} |  | correction, update |
| Certificate of conformity needs correction · {file} |  | correction, update |
| Certificate of origin needs correction · {file} |  | correction, update |
| Certificate of origin, form A needs correction · {file} |  | correction, update |
| Certificate of state registration needs correction · {file} |  | correction, update |
| Check the draft eBL · {file} |  | bill_of_lading |
| Codes confirmed · {file} |  | notice only |
| Declaration of conformity needs correction · {file} |  | correction, update |
| Due within two days on {file} | {file}: срок представления наступает в ближайшие два дня | reminder |
| eBL {ref} from {name} |  | notice only |
| eBL {ref} from {name} · {file} |  | ebl |
| eBL endorsed · {file} |  | notice only |
| eBL handed over · {file} |  | notice only |
| eBL issued · {file} |  | bill_of_lading |
| eBL not taken by WAVE · {file} |  | notice only |
| eBL now held on WAVE · {file} |  | notice only |
| eBL returned to you · {file} |  | ebl |
| eBL surrender accepted · {file} |  | ebl |
| eBL surrendered for delivery · {file} |  | notice only |
| eBL surrendered to {name} · {file} |  | notice only |
| eBL switched to paper · {file} |  | bank |
| First entry declaration needs correction · {file} |  | correction |
| Halal certificate needs correction · {file} |  | correction, update |
| Health certificate needs correction · {file} |  | correction, update |
| How the goods travel · {file} |  | update |
| Insurance certificate needs correction · {file} |  | correction |
| Invoice needs correction · {file} |  | correction |
| Letter of credit {ref} stands · {file} |  | decision |
| Message from {name} · {file} |  | message |
| New dates · {file} |  | update |
| No longer needed: Approval from another agency · {file} |  | update |
| No longer needed: Certificate of analysis · {file} |  | update |
| No longer needed: Certificate of origin · {file} |  | update |
| No longer needed: Certificate of origin, form A · {file} |  | update |
| No longer needed: CITES permit · {file} |  | update |
| No longer needed: Halal certificate · {file} |  | update |
| No longer needed: Health certificate · {file} |  | update |
| No longer needed: Import approval (EPA) · {file} |  | update |
| No longer needed: Import permit (Rosselkhoznadzor) · {file} |  | update |
| No longer needed: Master's report on live animals · {file} |  | update |
| No longer needed: Packing list · {file} |  | update |
| No longer needed: Phytosanitary certificate · {file} |  | update |
| No longer needed: Release request letter (Ministry of Health) · {file} |  | update |
| No longer needed: Safety data sheet (SDS) · {file} |  | update |
| No longer needed: Technical inspection report (EAEU conformity) · {file} |  | update |
| No longer needed: Temperature records · {file} |  | update |
| No longer needed: Type approval (Roskomnadzor) · {file} |  | update |
| No longer needed: Undertaking not to dispose (chemicals) · {file} |  | update |
| No longer needed: Veterinary certificate · {file} |  | update |
| Packing list needs correction · {file} |  | correction, update |
| Paper originals asked · {file} |  | bank |
| Phytosanitary certificate needs correction · {file} |  | correction, update |
| Proforma invoice needs correction · {file} |  | correction |
| Rail consignment note needs correction · {file} | Нужно исправить документ «Железнодорожная накладная» · {file} | correction |
| Registration certificate needs correction · {file} |  | correction, update |
| Road consignment note needs correction · {file} |  | correction |
| Tell {name} what to do with your unpaid documents · {file} |  | reminder |
| The air waybill consigns the goods to {name} · {file} |  | update |
| The rail consignment note consigns the goods to {name} · {file} | По документу «железнодорожная накладная» товары направлены в адрес АКБ «Северный капитал» · {file} | update |
| The road consignment note consigns the goods to {name} · {file} |  | update |
| The sea waybill consigns the goods to {name} · {file} |  | update |
| Vehicle type approval needs correction · {file} |  | correction, update |
| Veterinary certificate needs correction · {file} |  | correction, update |
| Your acceptance of the order is now firm · {file} |  | update |
| Your company is verified on {name} · {file} |  | verification |
| Your documents are presented to {name} · {file} |  | update |
| Your documents are sent for collection to {name} · {file} |  | update |

## To the supplier's agent (1)

| English | Russian | E-mail |
|---|---|---|
| {name} asks you to send its documents · {file} |  | documents_asked, update |

## To the supplier's bank (16)

| English | Russian | E-mail |
|---|---|---|
| {name} names you as the bank the credit nominates · {file} |  | bank |
| {name} received the originals · {file} |  | update |
| {name}: complying presentation, honoured · {file} |  | update |
| {name}: discrepant, refused · {file} |  | update |
| {name}: draft not paid at maturity · {file} |  | decision, update |
| {name}: draft paid · {file} |  | update |
| {name}: honoured on the applicant's waiver · {file} |  | update |
| {name}: presented to the importer for acceptance · {file} |  | update |
| {name}: presented to the importer for payment · {file} |  | update |
| {name}: proceeds remitted to the seller · {file} |  | update |
| Cancelled · {file} |  | update |
| Documents presented through you under the letter of credit · {file} |  | update |
| Documents sent for collection through you · {file} |  | update |
| eBL switched to paper · {file} |  | bank |
| Paper originals asked · {file} |  | bank |
| You hold the eBL · {file} |  | bank, ebl |
