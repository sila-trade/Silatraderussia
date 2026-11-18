// The turns' walks, share 1 of 4: every turn a file can take (a party declining, returning, asking, a measure, a
// cancellation, ...) paired with every other choice it can be taken with (journeys.test.ts holds the walker and the turns).
export {};

(globalThis as { journeys?: string }).journeys = "turns:1/4";
await import("./journeys.test");
