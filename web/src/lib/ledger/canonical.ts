/**
 * RFC 8785 JSON Canonicalization Scheme: one byte-exact text for a JSON value, so its hash is the same wherever it is
 * computed. Keys sorted by UTF-16 code units, no whitespace, numbers as ECMAScript prints them, strings escaped as
 * JSON.stringify does. Values JSON can't hold (non-finite numbers, lone surrogates, functions) are refused, not dropped.
 */
export function canonical(v: unknown): string {
  if (v === null || typeof v === "boolean") return String(v);
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new TypeError("canonical JSON: a number must be finite");
    return JSON.stringify(v);
  }
  if (typeof v === "string") {
    if (/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(v)) throw new TypeError("canonical JSON: a lone surrogate");
    return JSON.stringify(v);
  }
  if (Array.isArray(v)) return `[${v.map((x) => canonical(x === undefined ? null : x)).join(",")}]`;
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    const keys = Object.keys(o).filter((k) => o[k] !== undefined).sort();
    return `{${keys.map((k) => `${canonical(k)}:${canonical(o[k])}`).join(",")}}`;
  }
  throw new TypeError(`canonical JSON: a ${typeof v} has no JSON form`);
}
