// The regulated goods' walks, share 1 of 3: goods that bring in every requirement of the registry, each walked pairwise
// with the carriage, the seller's origin, the payment and the agencies (journeys.test.ts holds the walker and the goods).
export {};

(globalThis as { journeys?: string }).journeys = "regulated:1/3";
await import("./journeys.test");
