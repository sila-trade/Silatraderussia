import fs from "node:fs";
import { bankSetPdf } from "../src/pdf/bank-set";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
installServerEnv(); loadTariffFile(tariffPath());
const st = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).st;
const set = (st.bankSets ?? []).at(-1);
if (!set) throw new Error("no set");
const { bytes, pages } = await bankSetPdf(st, set, async () => null as never, "http://localhost:8214");
fs.writeFileSync(process.argv[3], bytes); console.log(set.id, pages);
