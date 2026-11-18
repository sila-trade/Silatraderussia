import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { type CountryFile, placeGroups, placesIn, searchPlaces } from "@core/places";
import { locodeDir } from "../src/core/env";

// The place list (the owner, 6 November): the whole list for the mode, no cut at 40; grouped by region, by road the
// border crossings first; and the spellings in common use found too (Erbil, Basra).

const country = (c: string) => placesIn(c, JSON.parse(fs.readFileSync(`${locodeDir()}/${c}.json`, "utf8")) as CountryFile);

describe("the place list", () => {
  it("finds a place by the spelling in common use", () => {
    const iq = country("IQ");
    expect(searchPlaces(iq, "Erbil", "land").map((p) => p.code)).toContain("IQIRB");
    expect(searchPlaces(iq, "Basrah", "sea")[0]?.code).toBe("IQBSR");
    expect(searchPlaces(country("SA"), "Mecca", "sea").map((p) => p.code)).toContain("SAMAK");
    expect(searchPlaces(country("KW"), "Abdali", "land").map((p) => p.code)).toEqual(["KWABD"]);
  });

  it("gives every place for the mode, by region, the border crossings first by road", () => {
    const iq = country("IQ"), groups = placeGroups(iq, "land");
    expect(groups[0]).toMatchObject({ border: true });
    expect(groups[0].places.map((p) => p.code)).toEqual(expect.arrayContaining(["IQSAF", "IQZAO"]));
    // each region once, in order, the places with none last; every road place in exactly one group
    const named = groups.filter((g) => !g.border).map((g) => g.region);
    expect(named.at(-1)).toBe("");
    expect(named.slice(0, -1)).toEqual([...named.slice(0, -1)].sort((a, b) => a!.localeCompare(b!)));
    expect(groups.find((g) => g.region === "Al Başrah")?.places.map((p) => p.name)).toContain("Umm Qasr Port");
    const road = iq.filter((p) => p.fn.includes("r"));
    expect(groups.flatMap((g) => g.places).map((p) => p.code).sort()).toEqual(road.map((p) => p.code).sort());
    // (by sea, no border crossings' group)
    expect(placeGroups(iq, "sea").some((g) => g.border)).toBe(false);
  });

  it("cuts nothing: a country's whole list for the mode", () => {
    const cn = country("CN"), all = cn.filter((p) => p.fn.includes("r")).length;
    expect(all).toBeGreaterThan(40);
    expect(placeGroups(cn, "land").reduce((n, g) => n + g.places.length, 0)).toBe(all);
  });

  it("reads a file from before regions were kept", () => {
    // (the file's own rows; Kuwait's customs posts UNECE lacks follow them, D711)
    expect(placesIn("KW", [["ABD", "Al 'Abdaliyah", "r"], ["MAA", "Chennai (ex Madras)", "s", ["Madras Port"]]]).slice(0, 2)).toEqual([
      { code: "KWABD", name: "Al 'Abdaliyah", fn: "r" },
      { code: "KWMAA", name: "Chennai", fn: "s", aliases: ["Madras Port", "Madras"] },
    ]);
  });
});
