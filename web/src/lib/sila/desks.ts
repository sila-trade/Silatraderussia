import { inLangOf, type Bi, type Lang } from "../i18n";
import { POSTS } from "./catalog";

/** One officer on a customs service's or an agency's desk, as Sila's admin lists them. */
export type DeskPerson = { id: string; name: Bi; role: Bi; post: string | null };

/** A desk's people as Sila's admin reads them (the owner, c22): found by name, position or post; a customs service's
 * people under the post they work at, those working at every post first, then the posts by name; an agency's people
 * in one list. `post` is the post's id, or null for every post (and for an agency's list). */
export function officersByPost<P extends DeskPerson>(people: readonly P[], customs: boolean, q: string, lang: Lang, allPosts: Bi): { post: string | null; name: string; people: P[] }[] {
  const postId = (p: P) => (customs && p.post && POSTS[p.post] ? p.post : null);
  const postName = (id: string | null) => (!customs ? "" : id ? inLangOf(POSTS[id].customs, lang) : inLangOf(allPosts, lang));
  const needle = q.trim().toLowerCase();
  const found = people.filter((p) => !needle || [inLangOf(p.name, lang), inLangOf(p.role, lang), postName(postId(p))].some((x) => x.toLowerCase().includes(needle)));
  const ids = [...new Set(found.map(postId))].sort((x, y) => (x === null ? -1 : y === null ? 1 : postName(x).localeCompare(postName(y), lang)));
  return ids.map((id) => ({ post: id, name: postName(id), people: found.filter((p) => postId(p) === id) }));
}
