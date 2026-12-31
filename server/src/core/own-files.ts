/**
 * A file of the company's (parameter `o`) the person (parameter `p`) sees: theirs or no one's there, or every one for
 * its administrators (the owner, c106). The rules core's policy.ts seesOwnFile and handlerOf, as SQL on the row
 * `shipments`: the one named, or else the first who worked it, while on the team.
 */
export const seesOwn = (o: number, p: number) => {
  const on = (x: string) => `(select id from people where id = ${x} and org = $${o} and data->>'left' is null)`;
  const first = `(select w.id from jsonb_array_elements_text(coalesce(shipments.data->'workers'->$${o}, '[]'::jsonb)) with ordinality as t(id, i) join people w on w.id = t.id and w.org = $${o} and w.data->>'left' is null order by t.i limit 1)`;
  return `(coalesce(${on(`shipments.data->'handler'->>$${o}`)}, ${first}, $${p}) = $${p} or exists (select 1 from people where id = $${p} and (data->>'admin')::boolean and data->>'left' is null))`;
};
