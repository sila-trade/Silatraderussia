// The deals' walks, share 1 of 2: every payment with every Incoterms rule, carriage and way of booking they go with
// (journeys.test.ts holds the walker and the choices).
export {};

(globalThis as { journeys?: string }).journeys = "deals:1/2";
await import("./journeys.test");
