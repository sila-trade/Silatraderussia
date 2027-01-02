import { installServerEnv, loadTariffFile, tariffPath } from "../../../app/server/src/core/env";
import { lineOf } from "@core/tariff";
installServerEnv(); loadTariffFile(tariffPath());
console.log(JSON.stringify(lineOf("2204217900") ?? lineOf("0101210000"), null, 1).slice(0, 1500));
