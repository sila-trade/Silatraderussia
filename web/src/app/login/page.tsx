"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { homeFor, useSession } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { HeroVideo } from "@/components/hero-video";
import { LoginForm } from "./login-form";
import { LIVE } from "@/lib/mode";
import { LiveLoginForm } from "@/components/live/auth";

// Backdrop: the glass SILA wordmark on the digital sea, rendered in Blender (brand/blender/sila_assets.py → hero-anim),
// as two art-directed masters: landscape for laptops, portrait for phones.

export default function LoginPage() {
  const { t, lang } = useT();
  const s = useSession();
  const router = useRouter();
  useEffect(() => {
    if (s) router.replace(homeFor(s));
  }, [s, router]);

  return (
    <main className="relative min-h-[100svh] overflow-x-hidden bg-ice text-fg">
      {/* moving sea: fills the screen in both orientations and stays put while the card scrolls */}
      <HeroVideo className="fixed inset-0" />
      <div className="pointer-events-none fixed inset-x-0 top-0 h-40 bg-gradient-to-b from-white/45 to-transparent" />
      <div className="pointer-events-none fixed inset-0 hidden bg-[linear-gradient(90deg,rgb(245_248_252/0.55)_0%,transparent_45%)] landscape:lg:block" />

      <header className="absolute inset-x-0 top-0 z-20 px-5 pt-5 sm:px-10 sm:pt-6">
        <div className="flex items-center gap-5">
          <Link href="/" aria-label="Sila"><Logo lang={lang} size="sm" /></Link>
        </div>
      </header>

      {/* tagline over the water, bottom left */}
      <div className="pointer-events-none fixed bottom-10 left-10 z-10 hidden max-w-lg landscape:lg:block">
        <p className="title text-[30px] text-navy-800 xl:text-[34px]">
          {lang === "ar" ? "الصلة بين التجارة والثقة" : lang === "ru" ? "Связь между торговлей и доверием" : "The link between trade and trust"}
        </p>
        <p className="mt-2 text-[14px] text-navy-800/75">{lang === "ar" ? "ملف شحنة واحد للمستورد والمصدّر والمخلّص والجمارك." : lang === "ru" ? "Одно досье поставки для импортера, экспортера, таможенного представителя и таможни." : "One shipment file for the importer, exporter, broker and customs."}</p>
      </div>

      {/* sign-in card */}
      {/* portrait: a sheet rising under the wordmark · landscape: a column on the right */}
      <section className="relative z-10 mx-auto w-full max-w-md px-4 pb-8 portrait:pt-[40svh]
        landscape:absolute landscape:inset-y-0 landscape:right-0 landscape:mx-0 landscape:flex landscape:w-[min(500px,52vw)] landscape:max-w-none landscape:flex-col landscape:[justify-content:safe_center] landscape:overflow-y-auto landscape:px-6 landscape:pt-20 landscape:lg:px-12">
        <div className="rise w-full rounded-2xl border border-white/70 bg-white/90 p-6 shadow-[0_30px_80px_-30px_rgb(6_18_42/0.55)] backdrop-blur-2xl sm:p-8 [@media(max-height:520px)]:p-5">
          <h1 className="title text-[24px] text-fg [@media(max-height:520px)]:text-[20px]">
            {lang === "ar" ? "تسجيل الدخول" : lang === "ru" ? "Войти" : "Sign in"}
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted [@media(max-height:520px)]:hidden">{t("signInSub")}</p>
          <div className="mt-6">{LIVE ? <LiveLoginForm /> : <LoginForm />}</div>
          <div className="mt-6 border-t border-line pt-4 text-[13px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link href="/verify/" className="inline-flex items-center gap-1 font-medium text-accent-text hover:text-navy-800">
                {t("verifyDoc")}<ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
              </Link>
              {LIVE
                ? <Link href="/register/" className="font-medium text-muted hover:text-fg">{lang === "ar" ? "لا حساب لكم في صلة؟ سجّلوا شركتكم" : lang === "ru" ? "Впервые в Sila? Зарегистрируйте компанию" : "New to Sila? Register your company"}</Link>
                : <Link href="/contact/" className="font-medium text-muted hover:text-fg">{lang === "ar" ? "جديد على صلة؟ تواصل معنا" : lang === "ru" ? "Впервые в Sila? Свяжитесь с нами" : "New to Sila? Talk to us"}</Link>}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
