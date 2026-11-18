"use client";
import Link from "next/link";
import { useState } from "react";
import { LifeBuoy } from "lucide-react";
import { GENERAL } from "@/lib/sila/actions";
import { helpOn } from "@/lib/sila/env";
import { OPERATOR } from "@/lib/sila/gov";
import type { Me } from "@/lib/sila/me";
import { sendMessage } from "@/lib/sila/store";
import { useT } from "../i18n-provider";
import { btn, cx, field, label, Modal } from "../ui";
import { useSay } from "./bits";
import { aboutFileWords } from "@/lib/sila/talk-words";
import { L_HELP_UI } from "@/lib/sila/library-ui";
import { UI } from "@/lib/sila/ui-words";

// Help inside the product, for companies and brokerages: a question goes to Sila's team as a message (actions.ts
// sendMessage), naming the file it is about when asked from one; the answer comes back in their Messages and by e-mail.
// People answer it: AI in Sila only reads uploads into fields (research/21_AI_SCOPE.md). Off until the owner decides
// (env.ts helpOn).

/** The header's Help: ask Sila's team, or read the common questions. */
export function HelpButton({ me }: { me: Me }) {
  const say = useSay();
  const { lang } = useT();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [start0, setStart0] = useState("");
  const [sent, setSent] = useState(false);
  const inbox = me.ws === "trade" || me.ws === "broker" ? `/${me.ws}/messages/?file=${GENERAL}&with=${OPERATOR}` : null;
  // asked from a file: the question says which
  const start = () => {
    const q = new URLSearchParams(window.location.search);
    const file = q.get("id") ?? q.get("file");
    const first = file && /^SF-/.test(file) ? say(aboutFileWords(file)) : "";
    setStart0(first.trim()); setText(first); setSent(false); setOpen(true);
  };
  const send = () => {
    const t = text.trim();
    if (!t) return;
    sendMessage(me.actor, OPERATOR, { en: t, ar: t });
    setSent(true);
  };
  if (!inbox || !helpOn()) return null;
  return (
    <>
      <button onClick={start} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg" aria-label={say(L_HELP_UI.help)} title={say(L_HELP_UI.help)}><LifeBuoy className="size-[18px]" /></button>
      <Modal open={open} onClose={() => setOpen(false)} title={say(L_HELP_UI.askSilaSTeam)}
        footer={sent
          ? <button onClick={() => setOpen(false)} className={btn.secondary}>{say(L_HELP_UI.close)}</button>
          : <><button onClick={() => setOpen(false)} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!text.trim() || text.trim() === start0} onClick={send} className={btn.primary}>{say(L_HELP_UI.send)}</button></>}>
        {sent
          ? <p className="text-[13.5px]">{say(L_HELP_UI.sentSilaSTeamAnswers)}<Link href={inbox} onClick={() => setOpen(false)} className="font-medium text-accent-text">{say(L_HELP_UI.openTheConversation)}</Link></p>
          : <>
              <label className={label} htmlFor="help-text">{say(L_HELP_UI.yourQuestion)}</label>
              <textarea id="help-text" rows={5} value={text} onChange={(e) => setText(e.target.value)} className={cx(field, "resize-y")} dir={lang === "ar" ? "rtl" : "ltr"} />
              <p className="mt-2 text-[12.5px]"><Link href="/faq/" target="_blank" className="font-medium text-accent-text">{say(L_HELP_UI.commonQuestions)}</Link></p>
            </>}
      </Modal>
    </>
  );
}
