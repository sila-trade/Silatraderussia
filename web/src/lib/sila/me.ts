"use client";
import { useMemo } from "react";
import { useSession } from "../auth";
import { useSila } from "./store";
import { viewFor } from "./view";
import { isLicensed } from "./roles";

export type { Me } from "./types";
import type { Me } from "./types";

/** The signed-in persona (workspace, organisation, person), or null before sign-in. */
export function useMe(): Me | null {
  const s = useSession();
  const all = useSila();
  // what this company may see: the server sends no more in live mode, and the demo shows the same (docs/adr/0014)
  const org0 = s?.org;
  const st = useMemo(() => (org0 ? viewFor(all, org0) : all), [all, org0]);
  if (!s?.ws || !s.org || !s.person) return null;
  const org = st.orgs[s.org];
  const person = st.people[s.person];
  if (!org || !person) return null;
  return { ws: s.ws, org, person, actor: { org: org.id, person: person.id }, admin: !!person.admin, licensed: s.ws === "broker" && isLicensed(person), st };
}
