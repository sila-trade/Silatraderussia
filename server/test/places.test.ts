import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { type CountryFile, placeGroups, placesIn, searchPlaces } from "@core/places";
import { locodeDir } from "../src/core/env";

// The place list (the owner, 6 November): the whole list for the mode, no cut at 40; grouped by region, by road the
// border crossings first; and the spellings in common use found too (Erbil, Basra).

const country = (c: string) => placesIn(c, JSON.parse(fs.readFileSync(`${locodeDir()}/${c}.json`, "utf8")) as CountryFile);

describe("the place list", () => {
  it("finds a place by the spelling in common use", () => {
    const cn = country("CN");
    expect(searchPlaces(cn, "Erenhot", "land").map((p) => p.code)).toContain("CNERC");
    expect(searchPlaces(cn, "Khorgos", "land").map((p) => p.code)).toContain("CNHRS");
    expect(searchPlaces(country("KZ"), "Petropavl", "land").map((p) => p.code)).toContain("KZPPK");
    expect(searchPlaces(country("MN"), "Zamiin-Uud", "land").map((p) => p.code)).toEqual(["MNZUU"]);
    // (printed with its country after it, by a comma, a slash or a dash: by its name; a hyphen inside a name stays)
    const tr = country("TR");
    for (const q of ["Istanbul, Turkiye", "ISTANBUL / TURKIYE", "Istanbul - Turkey"]) expect(searchPlaces(tr, q, "land")[0]?.code).toBe("TRIST");
  });

  it("gives every place for the mode, by region, the border crossings first by road", () => {
    const cn = country("CN"), groups = placeGroups(cn, "land");
    expect(groups[0]).toMatchObject({ border: true });
    expect(groups[0].places.map((p) => p.code)).toEqual(expect.arrayContaining(["CNMLX", "CNSFH"]));
    // each region once, in order, the places with none last; every road place in exactly one group
    const named = groups.filter((g) => !g.border).map((g) => g.region);
    expect(named.at(-1)).toBe("");
    expect(named.slice(0, -1)).toEqual([...named.slice(0, -1)].sort((a, b) => a!.localeCompare(b!)));
    expect(groups.find((g) => g.region === "Heilongjiang Sheng")?.places.map((p) => p.name)).toContain("Mudanjiang");
    const road = cn.filter((p) => p.fn.includes("r"));
    expect(groups.flatMap((g) => g.places).map((p) => p.code).sort()).toEqual(road.map((p) => p.code).sort());
    // (by sea, no border crossings' group)
    expect(placeGroups(cn, "sea").some((g) => g.border)).toBe(false);
  });

  it("cuts nothing: a country's whole list for the mode", () => {
    const cn = country("CN"), all = cn.filter((p) => p.fn.includes("r")).length;
    expect(all).toBeGreaterThan(40);
    expect(placeGroups(cn, "land").reduce((n, g) => n + g.places.length, 0)).toBe(all);
  });

  it("reads a file from before regions were kept", () => {
    // (the file's own rows; Russia's customs posts UNECE lacks follow them, D711)
    expect(placesIn("RU", [["VVO", "Vladivostok", "sa"], ["LED", "Saint Petersburg (ex Leningrad)", "sra", ["St Petersburg"]]]).slice(0, 2)).toEqual([
      { code: "RUVVO", name: "Vladivostok", fn: "sa" },
      { code: "RULED", name: "Saint Petersburg", fn: "sra", aliases: ["St Petersburg", "Leningrad"] },
    ]);
  });
});
