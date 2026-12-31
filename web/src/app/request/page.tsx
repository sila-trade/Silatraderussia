"use client";
import { Suspense, useEffect } from "react";
import { api } from "@/lib/live/api";
import { LIVE } from "@/lib/mode";
import { useT } from "@/components/i18n-provider";
import { useSearchParams } from "next/navigation";
import { PartyScreen } from "@/components/sila/party-screen";
import { LinkCode } from "@/components/sila/link-code";

/** The request link: what the party it was sent to is asked for on its file (components/sila/party-screen). */
function Inner() {
  const params = useSearchParams(), token = params.get("t") ?? "", chosen = params.get("lang");
  const { setLang } = useT();
  // the e-mail's "Read in English · Читать по-русски": the page reads in it, and the address's next e-mails start in it
  useEffect(() => {
    if (chosen !== "en" && chosen !== "ru") return;
    setLang(chosen);
    if (LIVE && token) void api("POST", "/api/auth/link-lang", { link: token, lang: chosen }).catch(() => {});
  }, [chosen, token, setLang]);
  return <><PartyScreen token={token} />{LIVE && <LinkCode />}</>;
}

export default function Page() {
  return <Suspense fallback={<main className="min-h-screen bg-ice" />}><Inner /></Suspense>;
}
