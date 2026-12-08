import type { z } from "zod";
import type { COMMANDS } from "@core/actions";
import type { TYPED } from "../../src/core/registry";

// Every field a command's arguments may carry under the rules' own types is one the server's schema takes, with every
// value the rules' type allows there (its objects are strict: a field it doesn't know, or a value of another type, is
// refused, 422, though the rules would take it; whether set or left out is the schema's to say). Checked by the typecheck, for
// every command at once: a vehicle's year on an invoice line and the on-board and arrival dates of an eBL were refused
// this way while the walks, which call the rules directly, passed (the gap audit of 7 November).

type Rest<F> = F extends (st: never, a: never, ...rest: infer R) => unknown ? R : never;
type AllKeys<T> = T extends unknown ? keyof T : never;
type At<T, K> = T extends unknown ? (K extends keyof T ? T[K] : never) : never;
type Leaf = string | number | boolean | null | undefined | bigint | symbol;
/** the field paths `S` allows that `T` doesn't know (a record in `T` knows every key), and those whose values `T` doesn't take (`:type`) */
type Unknown<S, T, P extends string> =
  S extends Leaf ? ([S] extends [T] ? never : `${P}:type`)
  : S extends readonly unknown[] ? (number extends S["length"]
      ? Unknown<NonNullable<S[number]>, NonNullable<At<NonNullable<T>, number>>, `${P}[]`>
      : { [I in Extract<keyof S, `${number}`>]: I extends AllKeys<NonNullable<T>> ? Unknown<NonNullable<S[I]>, NonNullable<At<NonNullable<T>, I>>, `${P}[${I}]`> : `${P}[${I}]` }[Extract<keyof S, `${number}`>])
  : S extends object ? { [K in keyof S & string]-?: string extends AllKeys<NonNullable<T>> ? never
      : K extends AllKeys<NonNullable<T>> ? Unknown<NonNullable<S[K]>, NonNullable<At<NonNullable<T>, K>>, `${P}.${K}`> : `${P}.${K}` }[keyof S & string]
  : never;
type Refused = { [N in keyof typeof TYPED]: Unknown<Rest<(typeof COMMANDS)[N]>, z.input<(typeof TYPED)[N]["args"]>, N> }[keyof typeof TYPED];

/** The fields the rules' types allow that no screen or link sends, each for its reason. */
type Internal =
  // a goods line's invoice currency and supplier part are the rules' own, set on the file's lines (docOf, standInLines);
  // a document's lines come from its form or the reader, which give neither (entryOut, reader/fields.ts)
  | `${"createShipment[0]" | "submitDocument[5]" | "addDocument[3]" | "sendAdvice[3]" | "renewPaper[2]" | "addPaper[2]"}.lines[].${"currency" | "part"}`
  // the bill's form sends only its editable fields (blEdits, BL_EDITABLE); the rest is the issuer's record of the bill
  | `saveBl[1].${"shipper" | "kind" | "source" | "doc" | "issuer" | "version" | "state" | "house" | "notes" | "amend" | "revise"}`
  // Sila's admin adds a person by name, e-mail, title and post; their rights are set by the company (setAccess)
  | `addPersonAt[1].${"licence" | "admin"}`
  // the server sends the due-diligence result to the rules itself (diligence.ts), not through the command endpoint
  | `diligenced[1].${"checks[].items[].doc" | "accounts"}`
  // the rules page adds a rule by its mode, origin or goods; a rule's trigger and its being off come from the catalog
  | `addRule[0].when.trigger.${"always" | "agency" | "hs" | "prohibited" | "decree" | "listed" | "origin" | "preference" | "fta" | "ftaOption" | "national" | "antiDumping" | "country" | "dispatched" | "through" | "from" | "mode" | "firstImport" | "purpose" | "branded" | "all" | "any" | "not"}`
  // (and the goods released in a member state, and Armenia's through Georgia: the file's own facts, engine.ts toRelease, viaThird)
  | "addRule[0].when.toRelease" | "addRule[0].when.viaThird"
  | "addRule[0].offByAdmin"
  // an order change the supplier accepts is made by the rules themselves (answerOrderChange), as the party that asked it
  | "correctDetails[2]";

/** a field the schema refuses that a form may send: add it to the schema (or, if no screen sends it, to Internal) */
export const refusedFields: [Exclude<Refused, Internal>] extends [never] ? true : Exclude<Refused, Internal> = true;
/** a field listed as internal that the schema takes now: take it off the list */
export const staleInternal: [Exclude<Internal, Refused>] extends [never] ? true : Exclude<Internal, Refused> = true;
