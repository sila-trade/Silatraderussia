"use client";
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Eye, EyeOff, Fingerprint, Loader2, Smartphone } from "lucide-react";
import { login, loginConfigured } from "@/lib/auth";
import { useT } from "@/components/i18n-provider";
import { btn, cx, field, label } from "@/components/ui";

const noSubscribe = () => () => {};

export function LoginForm() {
  const { t } = useT();
  const router = useRouter();
  const [error, setError] = useState<"bad" | "disabled" | null>(null);
  const [pending, setPending] = useState(false);
  const [show, setShow] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  // Sign-in is enabled only once this script runs. Before that, a tap on Sign in would send the browser's own
  // form submission, which puts the username and password in the address bar.
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!loginConfigured) return setError("disabled");
    const f = new FormData(e.currentTarget);
    setPending(true);
    const ok = await login(String(f.get("username") ?? "").trim(), String(f.get("password") ?? ""));
    if (ok) router.push("/workspaces/");
    else {
      await new Promise((r) => setTimeout(r, 400));
      setError("bad");
      setPending(false);
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={onSubmit} method="post" className="space-y-4" noValidate>
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-bad/25 bg-bad-soft px-3.5 py-3 text-[13px] text-bad">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {error === "bad" ? t("badCredentials") : t("loginDisabled")}
          </div>
        )}
        <div>
          <label htmlFor="username" className={label}>{t("username")}</label>
          <input id="username" name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required autoFocus className={field} />
        </div>
        <div>
          <label htmlFor="password" className={label}>{t("password")}</label>
          <div className="relative">
            <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className={cx(field, "pe-11")} />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? t("hidePassword") : t("showPassword")}
              className="absolute inset-y-0 end-0 flex items-center px-3.5 text-faint hover:text-fg">
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>
        <button type="submit" disabled={pending || !ready} className={cx(btn.primary, "group w-full py-2.5")}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {t("signIn")}
          {!pending && <ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:-scale-x-100" />}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-[12px] text-faint">
        <span className="h-px flex-1 bg-line" />{t("or")}<span className="h-px flex-1 bg-line" />
      </div>

      <div className="grid gap-2.5">
        <button type="button" onClick={() => setHint(t("comingSoon"))} className={cx(btn.secondary, "w-full py-2.5 text-[13px]")}>
          <Smartphone className="size-4 text-sea-500" />{t("mobileId")}
        </button>
        <button type="button" onClick={() => setHint(t("passkeySoon"))} className={cx(btn.secondary, "w-full py-2.5 text-[13px]")}>
          <Fingerprint className="size-4 text-sea-500" />{t("passkey")}
        </button>
      </div>
      {hint && <p className="mt-3 text-center text-xs text-muted" role="status">{hint}</p>}
    </div>
  );
}
