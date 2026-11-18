// The parts of SilaDocuments and SilaTitles (contracts/, docs/adr/0022) the server calls and reads. contracts/test/abi.ts
// checks each entry against the compiled contracts, so a change there fails here first.

const delivery = { type: "tuple", components: [
  { name: "document", type: "bytes32" }, { name: "to", type: "address" }, { name: "digest", type: "bytes32" }, { name: "docType", type: "bytes16" },
] } as const;
const deliveries = { type: "tuple", components: [
  { name: "from", type: "address" }, { name: "deliveries", type: "tuple[]", components: delivery.components }, { name: "deadline", type: "uint64" },
] } as const;
const move = { type: "tuple", components: [
  { name: "tokenId", type: "uint256" }, { name: "action", type: "bytes32" }, { name: "to", type: "address" },
  { name: "data", type: "bytes32" }, { name: "moves", type: "uint64" }, { name: "deadline", type: "uint64" },
] } as const;
const title = { type: "tuple", components: [
  { name: "carrier", type: "address" }, { name: "moves", type: "uint64" }, { name: "digest", type: "bytes32" },
  { name: "requester", type: "address" }, { name: "pending", type: "uint8" },
] } as const;

export const SILA_DOCUMENTS_ABI = [
  { type: "function", name: "register", stateMutability: "nonpayable", inputs: [{ name: "inbox", type: "address" }], outputs: [] },
  { type: "function", name: "approveKey", stateMutability: "nonpayable", inputs: [{ name: "inbox", type: "address" }, { name: "signer", type: "address" }], outputs: [] },
  { type: "function", name: "disableKey", stateMutability: "nonpayable", inputs: [{ name: "signer", type: "address" }], outputs: [] },
  { type: "function", name: "registered", stateMutability: "view", inputs: [{ name: "inbox", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { type: "function", name: "companyOf", stateMutability: "view", inputs: [{ name: "signer", type: "address" }], outputs: [{ name: "", type: "address" }] },
  { type: "function", name: "tokenIdOf", stateMutability: "pure", inputs: [{ name: "document", type: "bytes32" }, { name: "from", type: "address" }, { name: "to", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { type: "function", name: "deliveriesHash", stateMutability: "view", inputs: [{ name: "s", ...deliveries }], outputs: [{ name: "", type: "bytes32" }] },
  { type: "function", name: "deliver", stateMutability: "nonpayable", inputs: [{ name: "s", ...deliveries }, { name: "signer", type: "address" }, { name: "signature", type: "bytes" }], outputs: [] },
  { type: "function", name: "deliverMany", stateMutability: "nonpayable", inputs: [{ name: "ss", type: "tuple[]", components: deliveries.components }, { name: "signers", type: "address[]" }, { name: "signatures", type: "bytes[]" }], outputs: [] },
  { type: "function", name: "ownerOf", stateMutability: "view", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ name: "", type: "address" }] },
  { type: "function", name: "digestOf", stateMutability: "view", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ name: "", type: "bytes32" }] },
  { type: "function", name: "revokedIn", stateMutability: "view", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { type: "event", name: "Delivered", inputs: [
    { name: "tokenId", type: "uint256", indexed: true }, { name: "from", type: "address", indexed: true }, { name: "digest", type: "bytes32", indexed: true },
    { name: "document", type: "bytes32", indexed: false }, { name: "docType", type: "bytes16", indexed: false }, { name: "signer", type: "address", indexed: false },
  ] },
  { type: "error", name: "AlreadyDelivered", inputs: [{ name: "tokenId", type: "uint256" }] },
  { type: "error", name: "NotRegistered", inputs: [{ name: "inbox", type: "address" }] },
  { type: "error", name: "NotItsKey", inputs: [{ name: "signer", type: "address" }, { name: "inbox", type: "address" }] },
  { type: "error", name: "BadSignature", inputs: [] },
  { type: "error", name: "Expired", inputs: [{ name: "deadline", type: "uint64" }] },
] as const;

export const SILA_TITLES_ABI = [
  { type: "function", name: "tokenIdOf", stateMutability: "pure", inputs: [{ name: "bl", type: "bytes32" }], outputs: [{ name: "", type: "uint256" }] },
  { type: "function", name: "titleOf", stateMutability: "view", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ name: "t", ...title }, { name: "holder", type: "address" }] },
  { type: "function", name: "issue", stateMutability: "nonpayable", inputs: [
    { name: "bl", type: "bytes32" }, { name: "carrier", type: "address" }, { name: "to", type: "address" }, { name: "digest", type: "bytes32" },
    { name: "deadline", type: "uint64" }, { name: "signer", type: "address" }, { name: "signature", type: "bytes" },
  ], outputs: [{ name: "id", type: "uint256" }] },
  { type: "function", name: "arrive", stateMutability: "nonpayable", inputs: [
    { name: "bl", type: "bytes32" }, { name: "carrier", type: "address" }, { name: "to", type: "address" }, { name: "digest", type: "bytes32" }, { name: "ref", type: "bytes32" },
  ], outputs: [{ name: "id", type: "uint256" }] },
  { type: "function", name: "move", stateMutability: "nonpayable", inputs: [{ name: "m", ...move }, { name: "signer", type: "address" }, { name: "signature", type: "bytes" }], outputs: [] },
  { type: "event", name: "Action", inputs: [
    { name: "tokenId", type: "uint256", indexed: true }, { name: "action", type: "bytes32", indexed: true }, { name: "by", type: "address", indexed: true },
    { name: "to", type: "address", indexed: false }, { name: "data", type: "bytes32", indexed: false }, { name: "moves", type: "uint64", indexed: false }, { name: "signer", type: "address", indexed: false },
  ] },
  { type: "error", name: "AlreadyIssued", inputs: [{ name: "tokenId", type: "uint256" }] },
  { type: "error", name: "NoTitle", inputs: [{ name: "tokenId", type: "uint256" }] },
  { type: "error", name: "StaleMove", inputs: [{ name: "expected", type: "uint64" }, { name: "got", type: "uint64" }] },
  { type: "error", name: "NotNow", inputs: [{ name: "action", type: "bytes32" }] },
  { type: "error", name: "NotRegistered", inputs: [{ name: "inbox", type: "address" }] },
  { type: "error", name: "BadSignature", inputs: [] },
] as const;

/** The typed data the companies sign (EIP-712), as the contracts hash it. */
export const DELIVERIES_TYPES = {
  Deliveries: [{ name: "from", type: "address" }, { name: "deliveries", type: "Delivery[]" }, { name: "deadline", type: "uint64" }],
  Delivery: [{ name: "document", type: "bytes32" }, { name: "to", type: "address" }, { name: "digest", type: "bytes32" }, { name: "docType", type: "bytes16" }],
} as const;
export const ISSUE_TYPES = {
  Issue: [{ name: "bl", type: "bytes32" }, { name: "carrier", type: "address" }, { name: "to", type: "address" }, { name: "digest", type: "bytes32" }, { name: "deadline", type: "uint64" }],
} as const;
export const MOVE_TYPES = {
  Move: [
    { name: "tokenId", type: "uint256" }, { name: "action", type: "bytes32" }, { name: "to", type: "address" },
    { name: "data", type: "bytes32" }, { name: "moves", type: "uint64" }, { name: "deadline", type: "uint64" },
  ],
} as const;
