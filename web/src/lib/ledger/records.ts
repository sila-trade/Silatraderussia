// A file's records in the public distributed ledger (docs/adr/0022), as the server gives them to a viewer of the file
// (GET /api/chain/file/:id): each delivery it sent or received, and each move of the file's eBLs' titles.

/** a company's name in both languages */
type Bi = { en: string; ru?: string };

export type ChainRecord =
  | { kind: "delivery"; from: string; docs: { doc: string; type: string }[]; to: string[]; state: "done" | "waiting"; tx: string | null; block: number | null; at: string }
  | { kind: "title"; doc: string; action: string; by: string; to: string | null; state: "done" | "waiting"; tx: string | null; block: number | null; at: string };

export type ChainRecords =
  | { on: false; acts: [] }
  | { on: true; chainId: number | null; explorer: string | null; documents: string; titles: string | null; names: Record<string, Bi>; acts: ChainRecord[] };
