# The tariff's English, read from its Arabic

Kuwait's published tariff carries each line's Arabic as the law has it and an English rendering that is often rough
and sometimes wrong. Sila shows that English to importers, forwarders and brokers who read no Arabic, and the reader
matches goods against it, so a wrong line misleads both.

Every one of the 10,657 line texts was read against its Arabic. Where the English did not say what the Arabic says it
was rewritten in the name the trade and the nomenclature use: the HS's own wording where the line is an HS one,
Kuwait's practice where the line is Kuwait's own (bisht, ghutra, dallah, wizar).

- **4,851 lines corrected**, in `scripts/tariff/en-from-ar.tsv` (the code, the English as published, the English to
  use), applied by `python3 scripts/tariff/en-from-ar.py` after every tariff refresh. The published English is kept in
  the file so a refresh cannot apply a correction to a line whose text has moved: such a line is reported and left
  alone, to be read again. `server/test/tariff-english.test.ts` holds the two together.
- **40 lines whose Arabic and English disagree in a way the sources don't settle** are in
  `scripts/tariff/en-from-ar-questions.tsv`, for the owner to decide (مشالح/بشت, وزرة, كسارة زجاج, قدد, غرف).
- **The lines left as published** are in `scripts/tariff/en-from-ar-skipped.tsv`: chapter 3002's cultures and vaccines
  (67 lines), and nine lines the source leaves without any English, whose name the app reads from the GCC tariff's
  full text instead.

## The plain mistakes

| code | as published | as the Arabic reads |
| --- | --- | --- |
| 902139200002 | Swords | Forearms |
| 732690990003 | METAL TRUNTABLES. | Metal pallets |
| 681389000005 | DVDs | Discs |
| 610729000003 | Silk sleeveless shirts | Nightshirts of silk or silk waste |
| 741810000002 | Copper coffe cup | Coffee pots (dallah) of copper |
| 761699920000 | Aluminium manholes | Inspection manhole covers of aluminium |
| 890400000001 | Rail ships | Tugs |
| 843680900002 | Deodorizers | Poultry plucking machines |
| 950670000003 | Ski shoes with wheels | Roller skates |
| 961800000002 | Mannequin, incomplete embodiment | Tailors' dummies and complete human figures, not fully moulded |
| 701090000001 | Disposable glass bottles | Single-use glass bottles |

## Forty taken at random

| code | as published | as the Arabic reads |
| --- | --- | --- |
| 382761000000 | Containing 15 % or more by mass of 1 1 1-trifluoroethane (HFC-143a) | Containing 15% or more by mass of 1,1,1-trifluoroethane (HFC-143a) |
| 940290900002 | Foot straps | Leg supports |
| 252390000004 | Romanic cement | Roman cement |
| 620620000001 | Blouses for women and girls of wool or fine animal hair | Women's or girls' blouses of wool or fine animal hair |
| 330510200000 | Shampoo having a treatment functions | Shampoo with therapeutic or preventive properties |
| 870422920000 | Chassis, incorporating drivers cabin | Chassis incorporating the driver's cab |
| 850423000000 | Having a power handling capacity exceeding 10 000 KVA | Having a power handling capacity exceeding 10 000 kVA |
| 853720000007 | Fire system Controllers for a voltage exceeding 1 000 V | Fire system control boards for a voltage exceeding 1 000 V |
| 830300000002 | treasury (safe boxes) reinforced | Reinforced safes |
| 551519000003 | Woven fabrics mixed with polythene fibers | Woven fabrics mixed with polyethylene fibres |
| 291990000001 | Glycerol phosphoric acid | Glycerophosphoric acid |
| 870324120001 | Armored vehicles | Armoured cars |
| 070890300000 | Chickpeas fresh or shelled | Chickpeas, fresh or chilled |
| 841510209999 | Other Air conditioners of a capacity exceeding 70 000 BTU . | Other air conditioners of a capacity exceeding 70 000 BTU |
| 847160000002 | keyboard | Keyboards |
| 010410100001 | Pure- bred breeding sheep (males) | Pure-bred breeding sheep, males |
| 848340000006 | Speed shifts of hydraulic gears | Speed variators with hydraulic gearing |
| 621010900001 | Clothes made of felt | Garments made of felt |
| 570292100003 | Moquette made of synthetic textile material, non-velvet, ready | Moquette of synthetic textile materials, not of pile construction, made up |
| 961900100000 | Napkins for babies | Babies' nappies |
| 294000000008 | Mono sucrose acetate | Sucrose monoacetate |
| 721640100001 | Pieces of iron in L-shaped | L sections of iron |
| 091099220000 | bay leaves | Bay leaves |
| 040291110000 | Milk (evaporated milk) not containing added sugar or other sweetening matter | Evaporated milk, without added sugar or other sweetening matter |
| 040590100000 | fats and oils derived from cows milk | Fats and oils derived from cows' milk |
| 902110100001 | Shoes for orthodigita correction | Shoes for correcting the feet |
| 020860200002 | Half frozen camels | Camel half-carcasses, frozen |
| 830890100000 | Clasps, frames with clasps and the like of base metal, for garments, shoes, handbags, briefcases or travel goods and other articles of leather and textile | Clasps, frames with clasps, buckles with clasps and similar articles of base metal, for garments, footwear, travel goods, handbags and other articles of leather or textile |
| 560741200001 | Braided Fasten Thread of polyethylene | Binder or baler twine of polyethylene, plaited |
| 844811000003 | Reduction machines and equipments | Card reducing machines |
| 070999900003 | Milk thistle, fresh or chilled | Wild cardoon, fresh or chilled |
| 900319000002 | Plates of metal | Spectacle mountings of metal |
| 570232200001 | Carpet of Plush, velvet, not ready | Carpets of chenille yarn, pile, not made up |
| 847681009999 | Other automatic vending machines Incorporating heating or cooling devices | Other automatic vending machines incorporating heating or cooling devices |
| 870422910000 | Refrigerated vehicles | Vehicles fitted with refrigerated boxes |
| 910129009999 | Other wristwatches, hand-packing | Other hand-wound wrist-watches |
| 580110100000 | For making abayas (Mens cloaks) | For making abayas and mishlah cloaks |
| 740811000002 | The larger size of its cross section exceeds 6 mm in the form of irregular rolls | Of which the maximum cross-sectional dimension exceeds 6 mm, in irregular coils |
| 570339200000 | Carpets and rugs of chenille yarn | Carpets of chenille yarn |
| 560819000002 | Windows with eyes held by Ropes and Cordages | Knotted netting of cordage or rope |
