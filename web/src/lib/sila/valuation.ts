import type { Line } from "./types";

/**
 * The net weight a goods line states, as one fact: the packing list's line where it states one (the packer weighs the
 * goods), else the line's own (the invoice's). The declaration's box 38 (filing.ts packedLines) reads it; where the two documents differ, the weights check says so (engine.ts runChecks 1).
 */
export const statedNetKg = (own: Pick<Line, "netKg">, packing?: Pick<Line, "netKg">): number => packing?.netKg || own.netKg || 0;
