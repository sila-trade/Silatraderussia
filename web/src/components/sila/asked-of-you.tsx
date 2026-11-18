"use client";
import Link from "next/link";
import { askedOfYouWords } from "@/lib/sila/broker-words";
import { btn, Card, Empty } from "../ui";
import { useSay } from "./bits";

/** A shipment a client asked this brokerage to take on: in its requests until it answers (the file and its sheet alike). */
export function AskedOfYou({ id }: { id: string }) {
  const say = useSay(), w = askedOfYouWords(id);
  return <Card><Empty icon="queue" title={say(w.title)} sub={say(w.sub)} action={<Link href="/broker/requests/" className={btn.secondary}>{say(w.open)}</Link>} /></Card>;
}
