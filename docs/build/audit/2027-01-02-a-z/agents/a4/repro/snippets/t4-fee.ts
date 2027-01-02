import { setupFee, FEE_BANDS, customsFee } from "@core/payments";
const edges = [1, 199_999.99, 200_000, 200_000.01, 450_000, 450_000.01, 1_200_000, 1_200_000.01, 2_700_000, 2_700_000.01, 4_200_000, 4_200_000.01, 5_500_000, 5_500_000.01, 10_000_000, 10_000_000.01, 1e9];
for (const v of edges) console.log(v, setupFee(v), customsFee(v));
console.log(JSON.stringify(FEE_BANDS));
