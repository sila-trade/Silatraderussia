"""The Russian and EAEU instruments Sila's corpus holds the text of (docs/russia/CORPUS-MAP.md), as entries of
sources.json: where each is read, how it is split, and the part kept where Sila cites a code in part.

    python3 scripts/law/ru_sources.py        # writes them into sources.json, replacing earlier Russian entries

Alta-Soft (alta.ru/tamdoc) prints the consolidated text of the EAEU's acts and of the federal laws on foreign trade, each
on one page; ConsultantPlus (consultant.ru) prints the others, an article to a page. Both are secondary publishers of the
official texts (the EAEU's legal portal, pravo.gov.ru), kept current with every amendment; the Russian text is
authentic.
"""
import json, os

ALTA = "Consolidated text as published by Alta-Soft (alta.ru) from the official publication, with its amendments; the Russian text is authentic"
CONS = "Consolidated text as published by ConsultantPlus (consultant.ru), article by article, with its amendments; the Russian text is authentic"


def alta(id_, code, scheme="code", expect=1, **x):
    return {"id": id_, "expect": expect, "sources": [{"kind": "alta", "url": f"https://www.alta.ru/tamdoc/{code}/", "scheme": scheme, "lang": "ru", "official": False, "note": ALTA, **x}]}


def cons(id_, law, expect=1, **x):
    return {"id": id_, "expect": expect, "sources": [{"kind": "consultant", "url": f"https://www.consultant.ru/document/cons_doc_LAW_{law}/", "scheme": "code", "lang": "ru", "official": False, "note": CONS, **x}]}


RU = [
    # ---- the EAEU: the treaty, the customs code, the Commission's decisions
    alta("eaeu-treaty", "14bn0044", expect=118),
    alta("eaeu-customs-code", "16bn0124", expect=465),
    alta("eec-30-2015", "15kr0030", "decision", 100),
    alta("cu-299-2010", "10sr0299", "decision", 5),
    alta("cu-317-2010", "10sr0317", "decision", 5),
    alta("cu-318-2010", "10sr0318", "decision", 5),
    alta("eec-157-2016", "16sr0157", "decision", 5),
    alta("cu-257-2010", "10sr0257", "decision", 20),
    alta("cu-378-2010", "10sr0378", "decision", 5),
    alta("eec-160-2018", "18kr0160", "decision", 5),
    alta("eec-56-2018", "18kr0056", "decision", 10),
    alta("eec-62-2018", "18kr0062", "decision", 10),
    alta("eec-80-2021", "21sr0080", "decision", 2),
    alta("eec-49-2018", "18sr0049", "decision", 10),
    alta("eec-60-2018", "18sr0060", "decision", 10),
    alta("eec-130-2021", "21sr0130", "decision", 5),
    alta("eec-44-2018", "18sr0044", "decision", 5),
    alta("cu-620-2011", "11sr0620", "decision", 2),
    # ---- the technical regulations (each adopted by a decision; the regulation's own articles are the main text)
    alta("tr-ts-004", "11sr0768", "decision", 8),
    alta("tr-ts-005", "11sr0769", "decision", 8),
    alta("tr-ts-007", "11sr0797", "decision", 8),
    alta("tr-ts-008", "11sr0798", "decision", 8),
    alta("tr-ts-009", "11sr0799", "decision", 8),
    alta("tr-ts-010", "11sr0823", "decision", 8),
    alta("tr-ts-017", "11sr0876", "decision", 8),
    alta("tr-ts-018", "11sr0877", "decision", 8),
    alta("tr-ts-020", "11sr0879", "decision", 8),
    alta("tr-ts-021", "11sr0880", "decision", 30),
    alta("tr-ts-022", "11sr0881", "decision", 5),
    alta("tr-ts-033", "13sr0067", "decision", 5),
    alta("tr-ts-034", "13sr0068", "decision", 5),
    alta("tr-ts-035", "14sr0107", "decision", 2),
    alta("tr-eaeu-037", "16sr0113", "decision", 2),
    alta("tr-eaeu-041", "17sr0019", "decision", 2),
    alta("tr-eaeu-043", "17sr0040", "decision", 2),
    # ---- federal laws on Alta
    alta("ru-fz-289-2018", "18fz0289", expect=300),
    alta("ru-fz-164-2003", "03fz0164", expect=50),
    alta("ru-fz-173-2003", "03fz0173", expect=25),
    alta("ru-fz-52-1999", "99fz0052", expect=55),
    alta("ru-fz-206-2014", "14fz0206", expect=30),
    alta("ru-fz-109-1997", "97fz0109", expect=30),
    alta("ru-fz-61-2010", "10fz0061", expect=80),
    alta("ru-fz-323-2011", "11fz0323", expect=100),
    alta("ru-fz-150-1996", "96fz0150", expect=35),
    alta("ru-fz-7-2002", "02fz0007", expect=100),
    alta("ru-fz-89-1998", "98fz0089", expect=50),
    alta("ru-fz-63-2011", "11fz0063", expect=25),
    alta("ru-fz-152-2006", "06fz0152", expect=25),
    alta("ru-fz-149-2006", "06fz0149", expect=30),
    alta("ru-fz-161-2011", "11fz0161", expect=40),
    alta("ru-fz-15-2013", "13fz0015", expect=20),
    alta("ru-fz-171-1995", "95fz0171", expect=30),
    alta("ru-fz-41-1998", "98fz0041", expect=30),
    alta("ru-fz-488-2014", "14fz0488", expect=30),
    alta("ru-fz-259-2007", "07fz0259", expect=40),
    alta("ru-law-4804-1", "93z04804", expect=40),
    # the Code of Administrative Offences: its chapter on customs offences
    alta("ru-koap-16", "01fz0195", expect=20, only=["16-"]),
    # government decrees
    alta("ru-pp-342-2020", "20ps0342", "decision", 3),
    alta("ru-pp-515-2019", "19ps0515", "decision", 3),
    alta("ru-pp-778-2014", "14ps0778", "decision", 3),
    # ---- federal laws on ConsultantPlus
    cons("ru-fz-184-2002", 40241, 40),
    cons("ru-fz-29-2000", 25584, 25),
    cons("ru-law-4979-1", 4438, 20),
    cons("ru-fz-126-2003", 43224, 70),
    cons("ru-fz-115-2001", 32834, 15),
    cons("ru-fz-69-1994", 5438, 30),
    cons("ru-fz-498-2018", 314646, 20),
    cons("ru-fz-129-2001", 32881, 20),
    cons("ru-fz-86-2002", 37570, 80),
    cons("ru-law-2300-1", 305, 40),
    # the codes Sila cites in part: the Merchant Shipping Code's carriage of goods and the bill of lading (ch. VIII)
    # and shipping agency; the Civil Code's sale, carriage, forwarding, documentary credits and collections, agency;
    # the Tax Code's VAT and excise on imports
    cons("ru-ktm", 22916, 60, articles=[[115, 188], [232, 244]]),
    cons("ru-gk-1", 5142, 15, articles=[[160, 160], [368, 379], [432, 449]]),
    cons("ru-gk-2", 9027, 60, articles=[[454, 491], [506, 524], [784, 806], [861, 876], [971, 979], [990, 1011]]),
    cons("ru-nk-2", 28165, 30, articles=[[143, 177], [179, 186]]),
]


def main():
    path = os.path.join(os.path.dirname(__file__), "sources.json")
    manifest = json.load(open(path))
    ours = {x["id"] for x in RU}
    manifest = [x for x in manifest if x["id"] not in ours] + RU
    json.dump(manifest, open(path, "w"), ensure_ascii=False, indent=1)
    print(f"{len(RU)} Russian and EAEU instruments in sources.json ({len(manifest)} in all)")


if __name__ == "__main__":
    main()
