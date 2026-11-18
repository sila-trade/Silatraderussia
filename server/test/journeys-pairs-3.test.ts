// The generated walks, share 3 of 4: every pair of the choices a file is opened with, met by some walk (journeys.test.ts
// holds the walker and the choices). In files of their own so they run beside the picked walks, on the other cores.
export {};

(globalThis as { journeys?: string }).journeys = "pairs:3/4";
await import("./journeys.test");
