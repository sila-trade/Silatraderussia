import { describe, expect, it } from "vitest";
import { egrulKey, egrulLookup } from "../src/registries/egrul";
import { newestFile, readRepresentatives, representativesIn } from "../src/registries/representatives";
import type { Getter, Sender } from "../src/lib/get";

// Russia's registers, as their services answer (QA RF-07): the Unified State Register's search on egrul.nalog.ru and
// the FCS register of customs representatives in open data. Both answer only from Russia, so Sila reads them through
// its gateway there; here each answers as a stand-in.

const ok = (url: string, body: string) => ({ status: 200, body: Buffer.from(body), type: "application/json", url });
const VED = { k: "ul", n: "ОБЩЕСТВО С ОГРАНИЧЕННОЙ ОТВЕТСТВЕННОСТЬЮ \"ВЭД ПАРТНЕР\"", c: "ООО \"ВЭД ПАРТНЕР\"", i: "7801234567", o: "1147847268117", p: "780101001",
  a: "199106, ГОРОД САНКТ-ПЕТЕРБУРГ, ЛИНИЯ 26-Я В.О., Д. 15", g: "ГЕНЕРАЛЬНЫЙ ДИРЕКТОР: Орлов Павел Сергеевич", r: "14.05.2014", e: "" };

describe("Russia's registers (QA RF-07)", () => {
  it("the Unified State Register: the search posted, its token's result read once made, through the gateway; a captcha is a failure, tried again next round", async () => {
    const seen: string[] = [];
    let polls = 0;
    const post: Sender = async (url, body, _h, opts) => { seen.push(`POST ${url} ${new URLSearchParams(body).get("query")} via ${opts?.proxy}`); return ok(url, /query=7801234567/.test(body) ? "{\"t\":\"TOKEN1\",\"captchaRequired\":false}" : "{\"captchaRequired\":true}"); };
    const get: Getter = async (url, opts) => { seen.push(`GET ${url} via ${opts?.proxy}`); return ok(url, ++polls === 1 ? "{\"status\":\"wait\"}" : JSON.stringify({ rows: [VED] })); };
    const rows = await egrulLookup(get, post, "7801234567", { base: "https://egrul.test", proxy: "http://gw.test:3128", pause: async () => {} });
    expect(rows).toEqual([{ kind: "ul", name: VED.n, short: VED.c, inn: VED.i, ogrn: VED.o, kpp: VED.p, address: VED.a, head: VED.g, registered: "2014-05-14" }]);
    expect(seen).toEqual(["POST https://egrul.test/ 7801234567 via http://gw.test:3128", "GET https://egrul.test/search-result/TOKEN1 via http://gw.test:3128", "GET https://egrul.test/search-result/TOKEN1 via http://gw.test:3128"]);
    await expect(egrulLookup(get, post, "7700000000", { base: "https://egrul.test", pause: async () => {} })).rejects.toThrow(/captcha/);
    // an INN (10 or 12 digits) or an OGRN (13 or 15) as written; anything else is no key
    expect([egrulKey("7801 234567"), egrulKey("1147847268117"), egrulKey("0384/00")]).toEqual(["7801234567", "1147847268117", undefined]);
  });

  it("the register of customs representatives: the passport's newest file, read by its header's words, the INN and KPP from the contacts where the file has no column of their own", async () => {
    const passport = "property,title,value\nsource,Гиперссылка (URL) на набор,data-20261127T0000-structure-20191220T0928.csv data-20261128T0000-structure-20191220T0928.csv\n";
    expect(newestFile(passport, "https://customs.test/od")).toEqual({ url: "https://customs.test/od/data-20261128T0000-structure-20191220T0928.csv", asOf: "2026-11-28" });
    const file = "﻿\"Номер регистрации\";\"Наименование организации / филиала\";\"Дата начала деятельности\";\"Дата окончания деятельности\";\"Местонахождение, телефон, адрес электронной почты, ИНН, КПП\"\n"
      + "\"1395\";\"ООО \"\"ДТ ИНЬЕР\"\"\";\"27.10.2021\";\"12.11.2024\";\"RU, 180005, Псков, +7 (499) 159-30-30, ADMIN@TDI.RU, 7713279799, 602701001\"\n"
      + "\"384\";\"ООО \"\"ВЭД ПАРТНЕР\"\"\";\"14.05.2014\";\"\";\"RU, 199106, Санкт-Петербург, 7801234567, 780101001\"\n";
    expect(representativesIn(file)).toEqual([
      { entry: "1395", name: "ООО \"ДТ ИНЬЕР\"", inn: "7713279799", kpp: "602701001", since: "2021-10-27", ended: "2024-11-12" },
      { entry: "384", name: "ООО \"ВЭД ПАРТНЕР\"", inn: "7801234567", kpp: "780101001", since: "2014-05-14" },
    ]);
    const asked: string[] = [];
    const get: Getter = async (url, opts) => { asked.push(`${url} via ${opts?.proxy}`); return ok(url, url.endsWith("/meta.csv") ? passport : file); };
    const r = await readRepresentatives(get, { base: "https://customs.test/od", proxy: "http://gw.test:3128", fresh: true });
    expect({ asOf: r.asOf, rows: r.rows.length }).toEqual({ asOf: "2026-11-28", rows: 2 });
    expect(asked).toEqual(["https://customs.test/od/meta.csv via http://gw.test:3128", "https://customs.test/od/data-20261128T0000-structure-20191220T0928.csv via http://gw.test:3128"]);
  });
});
