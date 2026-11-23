/**
 * Where a party's lead and the file's step list come from: the act table (docs/build/PROCESS-MODEL.md, step 5). The
 * hand-written ones stay behind `leadFrom("plan")` only until they are deleted.
 */
let source: "plan" | "acts" = "plan";
export const leadFrom = (x: "plan" | "acts") => { source = x; };
export const fromActs = () => source === "acts";
