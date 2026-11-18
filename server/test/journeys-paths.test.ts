// The paths that go wrong, a credit's, a collection's and an eBL's (journeys.test.ts holds the walker). In a file of
// their own so they run beside the walks, on another core.
export {};

(globalThis as { journeys?: string }).journeys = "paths";
await import("./journeys.test");
