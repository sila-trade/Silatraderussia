"""The Russian and EAEU instruments Sila's corpus holds the text of (ADR 0025), as entries of
sources.json, each read from its official source only (official.py; the owner, 23 November 2026):

- Russia's acts: the official internet portal of legal information, pravo.gov.ru, in the wording in force
  (`kind: "pravo"`, found by the act's number and the day it was signed);
- the EAEU's acts: the EAEU's legal portal, docs.eaeunion.org, its official files in Russian (`kind: "eaeu"`, the
  act's page there, the latest the portal publishes);
- the technical regulations: the Eurasian Economic Commission's page for each (`kind: "eec"`), the text it publishes.

    python3 scripts/law/ru_sources.py        # writes them into sources.json; its other entries are kept

An instrument whose official text no official source here publishes as text (a scanned order, a convention the
depositary publishes as a scan) has no entry: the library lists it with its official link, and no text.
"""
import json, os


def pravo(id_, number, date, scheme="code", expect=1, **x):
    return {"id": id_, "expect": expect, "sources": [{"kind": "pravo", "number": number, "date": date, "scheme": scheme, "lang": "ru", "official": True, **x}]}


def eec(id_, pages, expect=1, **x):
    return {"id": id_, "expect": expect, "sources": [{"kind": "eec", "pages": pages, "scheme": "decision", "lang": "ru", "official": True, **x}]}


def eaeu(id_, page, scheme="decision", expect=1, **x):
    return {"id": id_, "expect": expect, "sources": [{"kind": "eaeu", "page": page, "scheme": scheme, "lang": "ru", "official": True, **x}]}


RU = [
    # ---- Russia's acts, in the wording in force on pravo.gov.ru
    pravo("ru-fz-289-2018", "289-ФЗ", "03.08.2018", "code", 300),
    pravo("ru-fz-164-2003", "164-ФЗ", "08.12.2003", "code", 50),
    pravo("ru-fz-173-2003", "173-ФЗ", "10.12.2003", "code", 25),
    pravo("ru-fz-86-2002", "86-ФЗ", "10.07.2002", "code", 80),
    pravo("ru-fz-161-2011", "161-ФЗ", "27.06.2011", "code", 40),
    pravo("ru-fz-115-2001", "115-ФЗ", "07.08.2001", "code", 15),
    pravo("ru-pp-342-2020", "342", "26.03.2020", "decision", 3),
    pravo("ru-fz-184-2002", "184-ФЗ", "27.12.2002", "code", 40),
    pravo("ru-fz-29-2000", "29-ФЗ", "02.01.2000", "code", 25),
    pravo("ru-fz-52-1999", "52-ФЗ", "30.03.1999", "code", 55),
    pravo("ru-law-2300-1", "2300-1", "07.02.1992", "code", 40),
    pravo("ru-law-4979-1", "4979-1", "14.05.1993", "code", 20),
    pravo("ru-fz-206-2014", "206-ФЗ", "21.07.2014", "code", 30),
    pravo("ru-fz-109-1997", "109-ФЗ", "19.07.1997", "code", 30),
    pravo("ru-fz-498-2018", "498-ФЗ", "27.12.2018", "code", 20),
    pravo("ru-pp-778-2014", "778", "07.08.2014", "decision", 3),
    pravo("ru-pp-891-2020", "891", "19.06.2020", "decision", 3),
    pravo("ru-fz-61-2010", "61-ФЗ", "12.04.2010", "code", 80),
    pravo("ru-fz-323-2011", "323-ФЗ", "21.11.2011", "code", 100),
    pravo("ru-fz-15-2013", "15-ФЗ", "23.02.2013", "code", 20),
    pravo("ru-fz-171-1995", "171-ФЗ", "22.11.1995", "code", 30),
    pravo("ru-fz-203-2023", "203-ФЗ", "13.06.2023", "code", 15),
    pravo("ru-fz-126-2003", "126-ФЗ", "07.07.2003", "code", 70),
    pravo("ru-fz-63-2011", "63-ФЗ", "06.04.2011", "code", 25),
    pravo("ru-fz-149-2006", "149-ФЗ", "27.07.2006", "code", 30),
    pravo("ru-fz-152-2006", "152-ФЗ", "27.07.2006", "code", 25),
    pravo("ru-pp-515-2019", "515", "26.04.2019", "decision", 3),
    pravo("ru-fz-7-2002", "7-ФЗ", "10.01.2002", "code", 100),
    pravo("ru-fz-89-1998", "89-ФЗ", "24.06.1998", "code", 50),
    pravo("ru-fz-150-1996", "150-ФЗ", "13.12.1996", "code", 35),
    pravo("ru-fz-69-1994", "69-ФЗ", "21.12.1994", "code", 30),
    pravo("ru-fz-41-1998", "41-ФЗ", "26.03.1998", "code", 30),
    pravo("ru-law-4804-1", "4804-1", "15.04.1993", "code", 40),
    pravo("ru-fz-488-2014", "488-ФЗ", "31.12.2014", "code", 30),
    pravo("ru-fz-129-2001", "129-ФЗ", "08.08.2001", "code", 20),
    pravo("ru-fz-259-2007", "259-ФЗ", "08.11.2007", "code", 40),
    # (the special permit for a heavy or oversized vehicle on the roads, Art. 31: TR-01, the audit of 14 December)
    pravo("ru-fz-257-2007", "257-ФЗ", "08.11.2007", "code", 40),
    pravo("ru-pp-2425-2021", "2425", "23.12.2021", "decision", 3),
    pravo("ru-pp-936-2021", "936", "19.06.2021", "decision", 3),
    pravo("ru-fz-412-2013", "412-ФЗ", "28.12.2013", "code", 25),
    pravo("ru-pp-1637-2024", "1637", "28.11.2024", "decision", 3),
    pravo("ru-pp-1291-2013", "1291", "26.12.2013", "decision", 3),
    # (the recycling fee on self-propelled machines and their trailers, beside 1291's on wheeled vehicles: QA RG-11)
    pravo("ru-pp-81-2016", "81", "06.02.2016", "decision", 3),
    pravo("ru-pp-908-2004", "908", "31.12.2004", "decision", 2),
    pravo("ru-pp-688-2008", "688", "15.09.2008", "decision", 2),
    pravo("ru-pp-1816-2024", "1816", "18.12.2024", "decision", 2),
    pravo("ru-pp-1042-2015", "1042", "30.09.2015", "decision", 2),
    pravo("ru-pp-372-2009", "372", "30.04.2009", "decision", 2),
    pravo("ru-pp-506-2022", "506", "29.03.2022", "decision", 2),
    pravo("ru-uk-79-2022", "79", "28.02.2022", "decision", 2),
    pravo("ru-uk-81-2022", "81", "01.03.2022", "decision", 2),
    pravo("ru-rp-430-2022", "430-р", "05.03.2022", "decision", 1),
    # (the duty rates on goods of the unfriendly states' origin, other than the ЕТТ's: tariff.ts nationalRate, QA CW-01)
    pravo("ru-pp-2240-2022", "2240", "07.12.2022", "decision", 3),
    pravo("ru-rp-792-2018", "792-р", "28.04.2018", "decision", 1),
    pravo("ru-pp-860-2019", "860", "05.07.2019", "decision", 3),
    pravo("ru-pp-1956-2019", "1956", "31.12.2019", "decision", 3),
    pravo("ru-pp-1957-2019", "1957", "31.12.2019", "decision", 3),
    pravo("ru-pp-1958-2019", "1958", "31.12.2019", "decision", 3),
    pravo("ru-pp-1953-2019", "1953", "31.12.2019", "decision", 3),
    pravo("ru-pp-2099-2020", "2099", "15.12.2020", "decision", 3),
    pravo("ru-pp-224-2019", "224", "28.02.2019", "decision", 3),
    pravo("ru-pp-1556-2018", "1556", "14.12.2018", "decision", 3),
    pravo("ru-pp-1684-2024", "1684", "30.11.2024", "decision", 3),
    # the codes Sila cites in part: the articles it cites, as ranges of their numbers (`articles`), or a chapter (`only`)
    pravo("ru-gk-1", "51-ФЗ", "30.11.1994", "code", 15, articles=[[160, 160], [368, 379], [432, 449]]),
    pravo("ru-gk-2", "14-ФЗ", "26.01.1996", "code", 60, articles=[[454, 491], [506, 524], [632, 649], [784, 806], [861, 876], [971, 979], [990, 1011]]),
    pravo("ru-gk-4", "230-ФЗ", "18.12.2006", "code", 10, articles=[[1252, 1252], [1477, 1487], [1515, 1515]]),
    pravo("ru-nk-2", "117-ФЗ", "05.08.2000", "code", 30, articles=[[143, 177], [179, 206]]),
    # (the law of 30.11.2026 setting the excise rates of ст. 193 for 2027 to 2029: the code's wording in force reads them only
    # from 1 January 2027, so the amending law itself is held as the portal published it, its articles 1 and 2, which amend the code)
    {"id": "ru-fz-363-2026", "expect": 1, "sources": [{"kind": "publication", "eo": "0001202611300083", "scheme": "code", "lang": "ru", "official": True, "articles": [[1, 2]]}]},
    pravo("ru-ktm", "81-ФЗ", "30.04.1999", "code", 60, articles=[[115, 188], [232, 244]]),
    pravo("ru-koap-16", "195-ФЗ", "30.12.2001", "code", 20, only=["16-"]),
    pravo("ru-uk-customs", "63-ФЗ", "13.06.1996", "code", 5, articles=[[194, 194], [200, 200], [226, 226]]),
    # (the production calendar, home.ts CALENDAR: the public holidays, and each year's decree moving the days off)
    pravo("ru-tk-112", "197-ФЗ", "30.12.2001", "code", 1, articles=[[112, 112]]),
    # ---- the EAEU's acts, from the EAEU's legal portal
    eaeu("cu-130-2009", "/documents/217/593/", "decision", 5),
    eaeu("cu-257-2010", "/documents/214/946/", "decision", 20),
    eaeu("cu-299-2010", "/documents/211/8993/", "decision", 5),
    eaeu("cu-317-2010", "/documents/211/700/", "decision", 5),
    eaeu("cu-318-2010", "/documents/211/716/", "decision", 5),
    eaeu("cu-378-2010", "/documents/208/5196/", "decision", 5),
    eaeu("cu-526-2011", "/documents/196/9308/", "decision", 2),
    eaeu("cu-607-2011", "/documents/198/8930/", "decision", 2),
    eaeu("cu-620-2011", "/documents/198/9107/", "decision", 2),
    eaeu("eaeu-customs-code", "/documents/236/2895/", "code", 465),
    eaeu("eaeu-labelling-2018", "/documents/236/3485/", "decision", 10),
    eaeu("eaeu-meddev-2014", "/documents/236/1397/", "decision", 10),
    eaeu("eaeu-medicines-2014", "/documents/236/1398/", "decision", 10),
    eaeu("eaeu-treaty", "/documents/236/8429/", "code", 118),
    eaeu("eec-130-2021", "/documents/386/6255/", "decision", 5),
    eaeu("eec-157-2016", "/documents/306/2830/", "decision", 5),
    eaeu("eec-158-2016", "/documents/306/2831/", "decision", 2),
    eaeu("eec-159-2016", "/documents/306/2832/", "decision", 5),
    eaeu("eec-160-2018", "/documents/253/3904/", "decision", 5),
    eaeu("eec-30-2015", "/documents/292/1553/", "decision", 100),
    eaeu("eec-44-2018", "/documents/326/3727/", "decision", 5),
    eaeu("eec-46-2016", "/documents/306/2370/", "decision", 5),
    eaeu("eec-49-2018", "/documents/326/3761/", "decision", 10),
    eaeu("eec-56-2018", "/documents/253/3587/", "decision", 10),
    eaeu("eec-60-2018", "/documents/326/3772/", "decision", 10),
    eaeu("eec-62-2018", "/documents/253/3599/", "decision", 10),
    eaeu("eec-78-2016", "/documents/306/2601/", "decision", 5),
    eaeu("eec-8-2017", "/documents/317/2804/", "decision", 2),
    eaeu("eec-80-2021", "/documents/386/6099/", "decision", 2),
    eaeu("eec-board-115-2020", "/documents/247/5342/", "decision", 1),
    eaeu("eec-board-12-2021", "/documents/379/5653/", "decision", 1),
    eaeu("eec-board-293-2012", "/documents/277/9229/", "decision", 3),
    eaeu("eec-board-42-2018", "/documents/253/3555/", "decision", 3),
    eaeu("eec-board-97-2025", "/documents/446/10234/", "decision", 1),
    eaeu("eec-rec-21-2017", "/documents/313/3271/", "decision", 1),
    eaeu("tr-eaeu-036", "/documents/306/2505/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-037", "/documents/306/2684/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-038", "/documents/306/2685/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-040", "/documents/306/2849/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-041", "/documents/317/2968/", "decision", 2),
    eaeu("tr-eaeu-042", "/documents/317/2966/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-043", "/documents/317/3079/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-044", "/documents/317/3141/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-045", "/documents/317/3401/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-046", "/documents/326/3935/", "decision", 2),  # (no text on the Commission's page: the portal's)
    # (the text layer of the portal's PDF reads «3д» as «Зд»: its Word files in Russian, in their archive)
    {"id": "tr-eaeu-047", "expect": 2, "sources": [{"kind": "files", "page": "https://docs.eaeunion.org/documents/326/4052/", "files": ["https://docs.eaeunion.org/upload/iblock/847/4w1umw9u5qa0vhtdrjs6ghr19gsodxz2/cncd_10122018_98_att.zip"], "scheme": "decision", "lang": "ru", "official": True}]},
    eaeu("eec-board-61-2019", "/documents/335/4311/", "decision", 2),
    eaeu("eec-board-99-2022", "/documents/399/6779/", "decision", 1),
    # (its PDF is a scan with the signatures: the Word file)
    {"id": "eec-council-62-2026", "expect": 1, "sources": [{"kind": "files", "page": "https://docs.eaeunion.org/documents/461/10761/", "files": ["https://docs.eaeunion.org/upload/iblock/b99/qu0lx8pv72wjcwq54s01jjnva61f9b28/Reshenie-Soveta-_-62-ot-20-maya-2026-g.doc"], "scheme": "decision", "lang": "ru", "official": True}]},
    eec("tr-eaeu-039", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/TR_EEC_039_2016.php"], 2),
    # (no text on the Commission's page; the portal's PDF and its Word archive hold the same text: the archive)
    {"id": "tr-eaeu-048", "expect": 2, "sources": [{"kind": "files", "page": "https://docs.eaeunion.org/documents/248/4875/", "files": ["https://docs.eaeunion.org/upload/iblock/a21/e3uyog1w9rzw3exlw2jxgvw87g6ekwmb/cncd_24122019_114_att.zip"], "scheme": "decision", "lang": "ru", "official": True}]},
    # (adopted on 20 May 2026, in force in Russia from 1 January 2028: the portal's Word archive)
    {"id": "tr-eaeu-053", "expect": 2, "sources": [{"kind": "files", "page": "https://docs.eaeunion.org/documents/461/10768/", "files": ["https://docs.eaeunion.org/upload/iblock/c1d/74b0wkwrzf2lcwb6rkxtn7j0lmyyb4vr/Skachat-v-word.zip"], "scheme": "decision", "lang": "ru", "official": True}]},
    eaeu("tr-eaeu-049", "/documents/248/5574/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-050", "/documents/386/6163/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-051", "/documents/386/6193/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-eaeu-052", "/documents/386/6266/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-ts-001-003", "/documents/193/8927/", "decision", 3),  # (no text on the Commission's pages: the portal's)
    eec("tr-ts-004", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/Down_Volt.php"], 8),
    eec("tr-ts-005", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopypakovki.php"], 8),
    eec("tr-ts-006", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopPirotehniki.php"], 2),
    eec("tr-ts-007", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopDeti.php"], 8),
    eec("tr-ts-008", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopToys.php"], 8),
    eec("tr-ts-009", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopParfum.php"], 8),
    eec("tr-ts-010", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopMashines.php"], 8),
    eec("tr-ts-011", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopLifts.php"], 2),
    eec("tr-ts-012", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopOborydovVzrivredi.php"], 2),
    eec("tr-ts-013", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/trebBenzin.php"], 2),
    eec("tr-ts-014", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopAutodorog.php"], 2),
    eec("tr-ts-015", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezpoZerna.php"], 2),
    eec("tr-ts-016", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopApparatov.php"], 2),
    eec("tr-ts-017", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopProductLegkProm.php"], 8),
    eec("tr-ts-018", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopKolesnTrS.php"], 8),
    eec("tr-ts-019", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopSIZ.php"], 2),
    eec("tr-ts-020", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/EMS.php"], 8),
    eec("tr-ts-021", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/PischevayaProd.php"], 30),
    eec("tr-ts-022", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/PischevkaMarkirovka.php"], 5),
    eec("tr-ts-023", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/SokovayaProd.php"], 2),
    eec("tr-ts-024", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/MasloGirov.php"], 2),
    eec("tr-ts-025", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopMebelProd.php"], 2),
    eaeu("tr-ts-026", "/documents/272/9578/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eec("tr-ts-027", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopSpecProd.php"], 2),
    eec("tr-ts-028", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopVzriv.php"], 2),
    eec("tr-ts-029", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopPischDobavok.php"], 2),
    eec("tr-ts-030", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/SmazMaterials.php"], 2),
    eec("tr-ts-031", ["https://eec.eaeunion.org/comission/department/deptexreg/tr/bezopSH.php"], 2),
    eaeu("tr-ts-032", "/documents/249/134/", "decision", 2),  # (no text on the Commission's page: the portal's)
    eaeu("tr-ts-033", "/documents/249/9684/", "decision", 5),  # (no text on the Commission's page: the portal's)
    eaeu("tr-ts-034", "/documents/249/8434/", "decision", 5),  # (no text on the Commission's page: the portal's)
    eaeu("tr-ts-035", "/documents/252/151/", "decision", 2),  # (no text on the Commission's page: the portal's)
]


def main():
    path = os.path.join(os.path.dirname(__file__), "sources.json")
    # (sources.json also holds what is entered there by hand: an act read from its publisher's files, a convention at its
    # depositary, the acts that amend an instrument; those are kept, and an entry here keeps the amendments listed for it)
    old = {x["id"]: x for x in json.load(open(path, encoding="utf-8"))} if os.path.exists(path) else {}
    out = []
    for x in RU:
        was = old.pop(x["id"], None)
        if was and was["sources"][0].get("amendments"):
            x["sources"][0]["amendments"] = was["sources"][0]["amendments"]
        out.append(x)
    out += list(old.values())
    json.dump(out, open(path, "w"), ensure_ascii=False, indent=1)
    print(f"{len(RU)} instruments written, {len(old)} kept as entered; every one from its official source")


if __name__ == "__main__":
    main()
