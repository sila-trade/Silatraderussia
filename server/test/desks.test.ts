import { describe, expect, it } from "vitest";
import { POSTS } from "@core/catalog";
import { officersByPost } from "@core/desks";

// The admin's list of a desk's people (the owner, c22): a customs service's people under their post, those at every
// post first, then the posts by name; found by name, position or post; an agency's people in one list.
describe("officersByPost", () => {
  const [p1, p2] = Object.keys(POSTS).sort((x, y) => POSTS[x].customs.ru!.localeCompare(POSTS[y].customs.ru!, "ru"));
  const all = { en: "All posts", ru: "Все посты" };
  const person = (id: string, post: string | null, role = "Инспектор") => ({ id, name: { en: id, ru: id }, role: { en: role, ru: role }, post });
  const people = [person("Б", p2), person("А", null, "Начальник отдела"), person("В", p1), person("Г", p2)];
  it("groups customs by post, every post first, the posts by name", () => {
    expect(officersByPost(people, true, "", "ru", all).map((g) => [g.post, g.people.map((p) => p.id)])).toEqual([[null, ["А"]], [p1, ["В"]], [p2, ["Б", "Г"]]]);
    expect(officersByPost(people, true, "", "ru", all)[0].name).toBe("Все посты");
  });
  it("finds by name, position or post", () => {
    expect(officersByPost(people, true, "начальник", "ru", all).flatMap((g) => g.people.map((p) => p.id))).toEqual(["А"]);
    expect(officersByPost(people, true, POSTS[p1].customs.ru!.slice(0, 12), "ru", all).flatMap((g) => g.people.map((p) => p.id))).toContain("В");
    expect(officersByPost(people, true, "никто", "ru", all)).toEqual([]);
  });
  it("keeps an agency's people in one list", () => {
    expect(officersByPost(people, false, "", "ru", all)).toEqual([{ post: null, name: "", people }]);
  });
});
