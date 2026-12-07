// Аудит 7 декабря 2026, карточка A5-09: в PDF пакета для подачи заголовок столбца «Происх.» шире столбца и
// разрывается на «Прои / сх.». Падает на 971700ce.
// Запуск: cd server && npx vitest run test/zz-audit/A5-09.test.ts
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { PDF_UI } from "@core/pdf-ui";
import { ITEM_COLUMNS } from "../../src/pdf/filing";
import { fontsOf } from "../../src/pdf/kit";

describe("the goods table of the filing PDF", () => {
  it("prints the origin column's Russian heading whole on one line (8 pt, as filing.ts draws the header row)", async () => {
    const f = await fontsOf(await PDFDocument.create());
    const heading = PDF_UI.origin.ru!;
    expect(f.r.widthOfTextAtSize(heading, 8)).toBeLessThanOrEqual(ITEM_COLUMNS[3].w);
  });
});
