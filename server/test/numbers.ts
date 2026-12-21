// Registration numbers for tests: an ОГРН and an ИНН with their check digits right (parties.ts validOgrn, validInn),
// one per n, so that registering refuses none of them (RA-07).
export const ogrnOf = (n: number) => { const b = `1127746${String(n % 100000).padStart(5, "0")}`; return b + String(Number(BigInt(b) % 11n) % 10); };
export const innOf = (n: number) => { const d = `77${String(n % 10000000).padStart(7, "0")}`.split("").map(Number); return d.join("") + String([2, 4, 10, 3, 5, 9, 4, 6, 8].reduce((a, k, i) => a + k * d[i], 0) % 11 % 10); };
