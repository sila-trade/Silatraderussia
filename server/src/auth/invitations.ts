import type { Org, Person } from "@core/types";
import type { Q } from "../db/q";

// Invitations to work at a company, customs or an agency that wait for an address. The e-mail carries a link
// (/accept/), and someone already signed in with that address, confirmed, sees them in Sila as well and takes them
// there: the address is the proof either way. A party's account asked for from its request link isn't one of these; it
// starts from that link only.

/** The seats waiting for this address, one per person: unused, in date, and nobody has taken the seat. */
export async function invitationsFor(q: Q, email: string) {
  return (await q.query<{ person: Person; org: Org }>(
    `select distinct on (p.id) p.data as person, o.data as org from auth_tokens t join people p on p.id = t.person join orgs o on o.id = p.org
      where t.purpose = 'invite' and t.email = lower($1) and t.used_at is null and t.expires_at > now() and t.data->>'claim' is null
        and p.user_id is null and not p."left" order by p.id`, [email])).rows;
}

/** Take one: its links end and the seat is the account's. False if it isn't waiting for this address any more. */
export async function takeInvitation(q: Q, email: string, person: string, userId: string) {
  const used = await q.query(
    `update auth_tokens set used_at = now() where purpose = 'invite' and person = $1 and email = lower($2) and used_at is null and expires_at > now()
       and data->>'claim' is null returning id`, [person, email]);
  if (!used.rowCount) return false;
  const r = await q.query("update people set user_id = $1 where id = $2 and user_id is null and not \"left\"", [userId, person]);
  return !!r.rowCount;
}
