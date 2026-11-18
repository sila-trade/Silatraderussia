// The configurations a file can be opened with, generated rather than picked: every choice a file is opened with
// (payment, Incoterms rule, carriage, goods, who sells, who books, the broker, ...), and the paces the parties may keep.
// Walking every combination is out of reach (billions), so the walks cover every pair of choices at least once: a defect
// that needs two choices together to show (a credit with a sea waybill, a collection by road) is met by some walk.

/** The values of each choice, and whether a combination of them can be opened at all. */
export type Dims = Record<string, readonly string[]>;
export type Combo = Record<string, string>;
/**
 * Whether a combination can be opened. It is asked of partial combinations too, as the walks are built choice by choice:
 * a rule holds while what it reads isn't chosen yet. `ahead` names choices to look ahead to, each with the choices its
 * rules read: a partial combination none of whose values for such a choice goes with is given up at once, rather than
 * after every combination of the choices between (a choice many rules read, chosen last).
 */
export type Valid = ((c: Combo) => boolean) & { ahead?: Record<string, readonly string[]> };

/** Every combination of the choices that `valid` lets through (for a few small choices only: it lists them all). */
export function every(dims: Dims, valid: Valid = () => true): Combo[] {
  let out: Combo[] = [{}];
  for (const [k, vs] of Object.entries(dims)) out = out.flatMap((c) => vs.map((v) => ({ ...c, [k]: v })));
  return out.filter(valid);
}

/**
 * A valid combination that has these choices, the rest picked in order (the first value that still leads somewhere).
 * Remembered per choices and rule (the search revisits the same partial combinations thousands of times as the walks are
 * generated): the same answer, once.
 */
export function complete(dims: Dims, valid: Valid, part: Combo): Combo | undefined {
  let byRule = known.get(dims);
  if (!byRule) known.set(dims, (byRule = new WeakMap()));
  let seen = byRule.get(valid);
  if (!seen) byRule.set(valid, (seen = new Map()));
  const key = Object.keys(dims).map((k) => part[k] ?? "").join("\u0001") + "\u0002" + Object.keys(part).filter((k) => !(k in dims)).sort().map((k) => `${k}=${part[k]}`).join("\u0001");
  if (seen.has(key)) { const c = seen.get(key); return c && { ...c, ...part }; }
  const c = search(dims, valid, part);
  // (bounded: the pairwise generation over every choice meets millions of partial combinations)
  if (seen.size >= 200_000) seen.clear();
  seen.set(key, c);
  return c && { ...c };
}
const known = new WeakMap<Dims, WeakMap<Valid, Map<string, Combo | undefined>>>();
function search(dims: Dims, valid: Valid, part: Combo): Combo | undefined {
  if (!valid(part)) return undefined;
  const k = Object.keys(dims).find((x) => part[x] === undefined);
  if (!k) return part;
  for (const [x, reads] of Object.entries(valid.ahead ?? {})) if (part[x] === undefined && dims[x] && !takes(dims, valid, part, x, reads)) return undefined;
  for (const v of dims[k]) { const c = complete(dims, valid, { ...part, [k]: v }); if (c) return c; }
  return undefined;
}

/**
 * Whether choice `x` has a value that goes with the partial combination. Its rules read only `reads`, so the answer
 * depends on those alone (the rest of the combination already holds), and is remembered by them.
 */
function takes(dims: Dims, valid: Valid, part: Combo, x: string, reads: readonly string[]): boolean {
  let byRule = ahead.get(dims);
  if (!byRule) ahead.set(dims, (byRule = new WeakMap()));
  let seen = byRule.get(valid);
  if (!seen) byRule.set(valid, (seen = new Map()));
  const key = `${x}\u0002${reads.map((r) => part[r] ?? "").join("\u0001")}`;
  let ok = seen.get(key);
  if (ok === undefined) {
    const read: Combo = Object.fromEntries(reads.filter((r) => part[r] !== undefined).map((r) => [r, part[r]]));
    ok = dims[x].some((v) => valid({ ...read, [x]: v }));
    seen.set(key, ok);
  }
  return ok;
}
const ahead = new WeakMap<Dims, WeakMap<Valid, Map<string, boolean>>>();

const pairKey = (a: string, va: string, b: string, vb: string) => `${a}=${va}|${b}=${vb}`;
/** The pairs of values a combination meets. */
const pairsOf = (keys: string[], c: Combo) => keys.flatMap((a, i) => keys.slice(i + 1).map((b) => pairKey(a, c[a], b, c[b])));

/** Every pair of values two choices can take together in some valid combination. */
export function possiblePairs(dims: Dims, valid: Valid = () => true): string[] {
  const keys = Object.keys(dims), out: string[] = [];
  keys.forEach((a, i) => keys.slice(i + 1).forEach((b) => {
    for (const va of dims[a]) for (const vb of dims[b]) if (complete(dims, valid, { [a]: va, [b]: vb })) out.push(pairKey(a, va, b, vb));
  }));
  return out;
}

/**
 * Combinations that together meet every pair of values two choices can take together (of the pairs some valid
 * combination has), built one at a time: each starts from the first pair not met yet, and takes each other choice's value
 * that meets the most pairs not met yet with the choices made so far (ties to the first), as long as the combination can
 * still be completed. The same set on every run. The pairs `covered` (walks made elsewhere) meet count as met.
 */
export function pairwise(dims: Dims, valid: Valid = () => true, covered: Combo[] = []): Combo[] {
  const keys = Object.keys(dims);
  const open = new Set(possiblePairs(dims, valid));
  for (const c of covered) for (const p of pairsOf(keys, c)) open.delete(p);
  const out: Combo[] = [];
  while (open.size) {
    const [first] = open;
    const [[a, va], [b, vb]] = first.split("|").map((x) => x.split("=") as [string, string]);
    const part: Combo = { [a]: va, [b]: vb };
    for (const k of keys) {
      if (part[k] !== undefined) continue;
      let best: string | undefined, gain = -1;
      for (const v of dims[k]) {
        const g = keys.filter((x) => part[x] !== undefined).filter((x) => open.has(keys.indexOf(x) < keys.indexOf(k) ? pairKey(x, part[x], k, v) : pairKey(k, v, x, part[x]))).length;
        if (g > gain && complete(dims, valid, { ...part, [k]: v })) { gain = g; best = v; }
      }
      part[k] = best!;
    }
    out.push(part);
    for (const p of pairsOf(keys, part)) open.delete(p);
  }
  return out;
}

/** The pairs of values a set of combinations leaves unmet, of those some valid combination has. */
export function unmet(dims: Dims, walked: Combo[], valid: Valid = () => true): string[] {
  const keys = Object.keys(dims);
  const met = new Set(walked.flatMap((c) => pairsOf(keys, c)));
  return possiblePairs(dims, valid).filter((p) => !met.has(p)).sort();
}
