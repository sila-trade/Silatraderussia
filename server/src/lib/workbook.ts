import { sheetLines, workbookActive, workbookSheets, XLSX_MIME, type Sheet } from "./xlsx";
import { XLS_MIME, xlsActive, xlsSheets } from "./xls";

// An Excel workbook as the file of an invoice, a packing list or a weight list (В-43), in either of Excel's formats: the
// workbook of today (.xlsx, xlsx.ts) or of Excel 97-2003 (.xls, xls.ts). Both are read into the same sheets.

export { XLS_MIME, XLSX_MIME };
/** the workbooks Sila takes, by the type their bytes say they are (sniff.ts) */
export const WORKBOOK_MIMES: readonly string[] = [XLSX_MIME, XLS_MIME];
export const isWorkbook = (mime?: string | null): boolean => !!mime && WORKBOOK_MIMES.includes(mime);
/** A workbook's visible sheets, by its format. */
export const sheetsOf = (bytes: Buffer, mime: string): Sheet[] => (mime === XLS_MIME ? xlsSheets(bytes) : workbookSheets(bytes));
/** A workbook's cells as the lines of pages, a sheet a page (sheetLines). */
export const workbookCells = (bytes: Buffer, mime: string) => sheetLines(sheetsOf(bytes, mime));
/** Why a workbook can't be kept though Sila reads its format: what it carries (objects, links to other files). */
export const workbookRefused = (bytes: Buffer, mime: string) => (mime === XLS_MIME ? xlsActive(bytes) : workbookActive(bytes));
