import { Ajv, type ErrorObject, type ValidateFunction } from "ajv";
import addFormats from "ajv-formats";
import issuance from "./spec/ebl-issuance-3.0.2.json" with { type: "json" };
import pint from "./spec/ebl-pint-3.0.0.json" with { type: "json" };
import surrender from "./spec/ebl-surrender-3.0.2.json" with { type: "json" };

// DCSA's own schemas (spec/NOTICE.md), compiled once: whatever Sila sends to another platform or a carrier, and
// whatever it accepts from them, is checked against the published definition first.

const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: true });
addFormats.default ? addFormats.default(ajv) : (addFormats as unknown as (a: Ajv) => void)(ajv);
const SPECS = { issuance, surrender, pint } as const;

/** OpenAPI 3.0 writes `exclusiveMinimum: true` beside `minimum` (draft-04); JSON Schema since draft-06 takes the bound
 * itself. The published files stay as they are; this converts a copy as it is loaded. */
function draft2020(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(draft2020);
  if (!node || typeof node !== "object") return node;
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) o[k] = draft2020(v);
  for (const [flag, bound] of [["exclusiveMinimum", "minimum"], ["exclusiveMaximum", "maximum"]] as const) {
    if (typeof o[flag] === "boolean") {
      if (o[flag] && typeof o[bound] === "number") { o[flag] = o[bound]; delete o[bound]; } else delete o[flag];
    }
  }
  return o;
}
for (const [id, spec] of Object.entries(SPECS)) ajv.addSchema({ ...(draft2020(spec) as object), $id: id });

export type SpecName = keyof typeof SPECS;
const cache = new Map<string, ValidateFunction>();
function validator(spec: SpecName, name: string): ValidateFunction {
  const key = `${spec}#/components/schemas/${name}`;
  let v = cache.get(key);
  if (!v) {
    v = ajv.getSchema(key);
    if (!v) throw new Error(`DCSA: no schema ${name} in ${spec}`);
    cache.set(key, v);
  }
  return v;
}

export type Problem = { path: string; message: string };
const problems = (errs: ErrorObject[] | null | undefined): Problem[] => (errs ?? []).map((e) => ({ path: e.instancePath || "/", message: `${e.message ?? "invalid"}${e.params && "allowedValues" in e.params ? ` (${(e.params.allowedValues as unknown[]).join(", ")})` : ""}` }));

/** The value against a named schema of a DCSA spec: no problems, or what's wrong and where. */
export function check(spec: SpecName, name: string, value: unknown): Problem[] {
  const v = validator(spec, name);
  return v(value) ? [] : problems(v.errors);
}
