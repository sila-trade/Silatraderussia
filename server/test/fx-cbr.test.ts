import { describe, expect, it } from "vitest";
import { cbrTable } from "../src/reference/fx";

// The Bank of Russia's daily table (cbr.ru, XML_daily.asp) as Sila reads it: its day, and each currency in roubles per
// one unit, its nominal divided out (100 yen, 10 rupees); the rouble itself and anything without a code or a number left
// out. The figures are round ones in the bank's format.
describe("the Bank of Russia's table", () => {
  const xml = `<?xml version="1.0" encoding="windows-1251"?><ValCurs Date="22.11.2026" name="Foreign Currency Market">
<Valute ID="R01235"><NumCode>840</NumCode><CharCode>USD</CharCode><Nominal>1</Nominal><Name>Доллар США</Name><Value>81,2345</Value><VunitRate>81,2345</VunitRate></Valute>
<Valute ID="R01820"><NumCode>392</NumCode><CharCode>JPY</CharCode><Nominal>100</Nominal><Name>Японских иен</Name><Value>53,2100</Value><VunitRate>0,5321</VunitRate></Valute>
<Valute ID="R01270"><NumCode>356</NumCode><CharCode>INR</CharCode><Nominal>10</Nominal><Name>Индийских рупий</Name><Value>9,5400</Value><VunitRate>0,954</VunitRate></Valute>
<Valute ID="X"><NumCode>643</NumCode><CharCode>RUB</CharCode><Nominal>1</Nominal><Name>Рубль</Name><Value>1,0000</Value></Valute>
<Valute ID="Y"><NumCode>000</NumCode><CharCode>XX</CharCode><Nominal>1</Nominal><Name>?</Name><Value>-</Value></Valute>
</ValCurs>`;
  it("gives the table's day and each currency's roubles per unit", () => {
    const t = cbrTable(xml);
    expect(t.day).toBe("2026-11-22");
    expect(t.rows).toEqual([{ currency: "USD", rate: 81.2345 }, { currency: "JPY", rate: 0.5321 }, { currency: "INR", rate: 0.954 }]);
  });
  it("reads no day from what isn't the bank's table", () => {
    expect(cbrTable('[{"base":"KWD"}]')).toEqual({ day: undefined, rows: [] });
  });
});
