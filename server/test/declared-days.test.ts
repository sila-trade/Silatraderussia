import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ratesDay, registeredDay, registeredOn, registeringPost, registeringPostOf, validOn } from "@core/declared";
import { resetEnv, setEnv } from "@core/env";
import { atRatesOf, hasRatesOn, rateDayOf, setRates, setRatesByDay, toRub } from "@core/tariff";

// The days a declaration's facts are read on (ТК ЕАЭС ст. 6 п. 1, ст. 38 п. 8; Решение Совета ЕЭК № 130, п. 9): one
// function each in declared.ts, read by the checks, the duty and excise, and the exchange rates.
const at = (iso: string) => setEnv({ now: () => Date.parse(iso) });
const file = (eta: string | undefined, declaration: Record<string, unknown> = {}) => ({ eta, declaration: { state: "draft", ...declaration } }) as never;

describe("the day a declaration was registered", () => {
  afterEach(() => resetEnv());
  it("is the day its number states, else the day the broker recorded the filing; none before; an application's number for goods released before it", () => {
    at("2026-12-07T09:00:00.000Z");
    expect(registeredOn("10702070/041226/5012345")).toBe("2026-12-04");
    expect(registeredOn("10702070/311326/5012345")).toBeUndefined();
    expect(registeredDay(file(undefined))).toBeUndefined();
    expect(registeredDay(file(undefined, { filedAt: "2026-12-07T07:00:00.000Z", tempNo: "10702070/041226/5012345" }))).toBe("2026-12-04");
    expect(registeredDay(file(undefined, { filedAt: "2026-12-07T07:00:00.000Z", tempNo: "no number" }))).toBe("2026-12-07");
    expect(registeredDay(file(undefined, { release: { ref: "10702070/050127/0000001", on: "2027-01-05T09:00:00.000Z", early: { basis: "aeo" } } }))).toBe("2027-01-05");
  });
});

describe("the post that registered a declaration", () => {
  // (В-24: customs' system assigns an electronic declaration to a centre at registration, приказ Минфина № 45н; Sila
  // names it from the number, and none before)
  it("is the post its number begins with, by the classifier's name; none before the declaration has its number", () => {
    expect(registeringPost("10323020/011126/3001234")).toEqual({ code: "10323020", name: { en: "Новороссийский таможенный пост (центр электронного декларирования)", ru: "Новороссийский таможенный пост (центр электронного декларирования)" } });
    // (a name the classifier writes from a small letter reads from a capital)
    expect(registeringPost("10001010/011126/3001234")?.name?.ru).toBe("Таможенный пост Аэропорт Внуково (пассажирский)");
    // a code not a post in force: the code alone
    expect(registeringPost("10999990/011126/3001234")).toEqual({ code: "10999990" });
    expect(registeringPost(undefined)).toBeUndefined();
    expect(registeringPost("not a number")).toBeUndefined();
    expect(registeringPostOf(file(undefined))).toBeUndefined();
    expect(registeringPostOf(file(undefined, { state: "filed", tempNo: "10228020/041226/5012345" }))?.code).toBe("10228020");
  });
});

describe("the day whose rates and certificates count", () => {
  afterEach(() => resetEnv());
  it("is the registration day once there is one; before it the later of today and the arrival", () => {
    at("2027-01-10T09:00:00.000Z");
    // not filed, arriving before today: today
    expect(ratesDay(file("2026-12-26T03:00:00.000Z"))).toBe("2027-01-10");
    // not filed, arriving after today: the arrival; no arrival: today
    expect(ratesDay(file("2027-02-01T03:00:00.000Z"))).toBe("2027-02-01");
    expect(ratesDay(file(undefined))).toBe("2027-01-10");
    // registered: its day alone, whatever the arrival
    expect(ratesDay(file("2026-12-26T03:00:00.000Z", { state: "filed", filedAt: "2027-01-12T09:00:00.000Z" }))).toBe("2027-01-12");
    expect(ratesDay(file("2027-02-01T03:00:00.000Z", { state: "filed", filedAt: "2026-12-15T09:00:00.000Z" }))).toBe("2026-12-15");
    // released before its declaration, on an application
    expect(ratesDay(file("2026-12-26T03:00:00.000Z", { release: { ref: "10702070/050127/0000001", on: "2027-01-05T12:00:00.000Z", early: { basis: "aeo" } } }))).toBe("2027-01-05");
  });
  it("is for a conformity document the rates' day; for any other certificate the arrival's", () => {
    at("2027-01-10T09:00:00.000Z");
    const f = file("2026-12-26T03:00:00.000Z");
    expect(validOn(f, "COC")).toBe("2027-01-10");
    expect(validOn(f, "DOCONF")).toBe("2027-01-10");
    expect(validOn(f, "VET")).toBe("2026-12-26");
    expect(validOn(file("2026-12-26T03:00:00.000Z", { state: "filed", filedAt: "2027-01-12T09:00:00.000Z" }), "COC")).toBe("2027-01-12");
    expect(validOn(file("2026-12-26T03:00:00.000Z", { state: "filed", filedAt: "2027-01-12T09:00:00.000Z" }), "VET")).toBe("2026-12-26");
  });
});

describe("the Bank of Russia's table in force on a day", () => {
  beforeEach(() => { setRates({ USD: 83.2502 }, { date: "2026-12-08", source: "Bank of Russia" }); setRatesByDay({ "2026-12-05": { USD: 83.3782 }, "2026-12-08": { USD: 83.2502 } }); });
  it("is the last one published on or before the day: Saturday's on Monday; none before the first", () => {
    expect(rateDayOf("2026-12-07")).toBe("2026-12-05");
    expect(atRatesOf("2026-12-07", () => toRub(1, "USD"))).toBe(83.3782);
    expect(atRatesOf("2026-12-08", () => toRub(1, "USD"))).toBe(83.2502);
    expect(hasRatesOn("2026-12-04")).toBe(false);
  });
  it("is kept as the bank publishes it, never rounded", () => {
    setRates({ GBP: 108.2253 }, { date: "2026-12-08", source: "Bank of Russia" });
    expect(toRub(1, "GBP")).toBe(108.2253);
  });
});
