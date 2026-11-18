"use client";
import { useEffect, useState } from "react";
import { Mail, Send } from "lucide-react";
import { PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { btnLg, cx, field, label, Select } from "@/components/ui";
import { CONTACT_EMAIL } from "@/lib/site";
import { mailAppWords } from "@/lib/sila/site-words";

type Role = "broker" | "importer" | "exporter" | "forwarder" | "bank" | "customs" | "other";

/** links from the Solutions pages arrive with an anchor: it chooses who is writing */
const FROM_LINK: Record<string, Role> = { brokers: "broker", importers: "importer", exporters: "exporter", logistics: "forwarder", banks: "bank", government: "customs", security: "other" };

/**
 * Company: contact. A plain form and the address. The site has no server, so sending opens the visitor's e-mail app with
 * the message written out, addressed to the team.
 */
export default function Contact() {
  const tx = useTx();
  const roles: [Role, string][] = [
    ["broker", tx("Customs broker", "مخلّص جمركي", "Таможенный брокер")],
    ["importer", tx("Importer", "مستورد", "Импортёр")],
    ["exporter", tx("Exporter or supplier", "مصدّر أو مورد", "Экспортёр или поставщик")],
    ["forwarder", tx("Forwarder or shipping agent", "وكيل شحن أو وكيل ملاحي", "Экспедитор или морской агент")],
    ["bank", tx("Bank", "بنك", "Банк")],
    ["customs", tx("Customs or government", "جمارك أو جهة حكومية", "Таможня или государственный орган")],
    ["other", tx("Other", "غير ذلك", "Другое")],
  ];
  const [f, setF] = useState({ name: "", company: "", email: "", role: "" as Role | "", message: "" });
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  useEffect(() => {
    const read = () => { const r = FROM_LINK[decodeURIComponent(location.hash.slice(1))]; if (r) setF((v) => ({ ...v, role: r })); };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const who = roles.find(([r]) => r === f.role)?.[1];
    const subject = ["Sila", who, f.company.trim()].filter(Boolean).join(" · ");
    const body = [f.message.trim(), "", f.name.trim(), f.company.trim(), f.email.trim()].filter((l, i) => i < 2 || l).join("\n");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  const input = cx(field, "py-2.5 text-[15px]");
  return (
    <SitePage>
      <PageHero
        title={tx("Talk to the Sila team", "تحدّثوا إلى فريق صلة", "Свяжитесь с командой Sila")}
        sub={tx("Tell us who you are and how your shipments move today. We reply in Arabic or English.", "أخبرنا من أنتم وكيف تُدار شحناتكم اليوم، ونرد بالعربية أو الإنجليزية.", "Расскажите, кто вы и как сейчас проходят ваши поставки. Мы отвечаем на арабском или английском языке.")} />

      <Section tone="white">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
          <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-8">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="c-name" className={label}>{tx("Name", "الاسم", "Имя")}</label>
                <input id="c-name" required autoComplete="name" value={f.name} onChange={set("name")} className={input} />
              </div>
              <div>
                <label htmlFor="c-company" className={label}>{tx("Company", "الشركة", "Компания")}</label>
                <input id="c-company" autoComplete="organization" value={f.company} onChange={set("company")} className={input} />
              </div>
              <div>
                <label htmlFor="c-email" className={label}>{tx("Work e-mail", "البريد الإلكتروني للعمل", "Рабочий e-mail")}</label>
                <input id="c-email" type="email" required autoComplete="email" value={f.email} onChange={set("email")} className={cx(input, "ltr")} />
              </div>
              <div>
                <label htmlFor="c-role" className={label}>{tx("You are", "دوركم", "Вы")}</label>
                <Select id="c-role" required value={f.role} onChange={set("role")} className={input}>
                  <option value="" disabled>{tx("Choose one", "اختاروا", "Выберите вариант")}</option>
                  {roles.map(([r, t]) => <option key={r} value={r}>{t}</option>)}
                </Select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="c-message" className={label}>{tx("Message", "الرسالة", "Сообщение")}</label>
                <textarea id="c-message" required rows={5} value={f.message} onChange={set("message")} className={input}
                  placeholder={tx("How do your shipments move today, and what would you like Sila to help with?", "كيف تنتقل شحناتكم اليوم، وبماذا تريد أن تساعدكم صلة؟", "Как сейчас проходят ваши поставки и с чем Sila могла бы помочь?")} />
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
              <button type="submit" className={btnLg.primary}><Send className="size-4 rtl:-scale-x-100" />{tx("Send message", "أرسلوا الرسالة", "Отправить сообщение")}</button>
              <p className="text-caption text-faint">{sent
                ? ((w) => tx(w.en, w.ar, w.ru))(mailAppWords(CONTACT_EMAIL))
                : tx("Opens your e-mail app with the message ready to send.", "يفتح تطبيق البريد لديكم والرسالة جاهزة للإرسال.", "Откроет вашу почтовую программу с готовым к отправке сообщением.")}</p>
            </div>
          </form>

          <div className="space-y-8 lg:pt-2">
            <div>
              <h2 className="text-title font-semibold text-fg">{tx("E-mail", "البريد الإلكتروني", "E-mail")}</h2>
              <a href={`mailto:${CONTACT_EMAIL}`} className="mt-2 inline-flex items-center gap-2 text-[17px] font-semibold text-accent-text hover:text-navy-800"><Mail className="size-5" /><span className="ltr">{CONTACT_EMAIL}</span></a>
            </div>
          </div>
        </div>
      </Section>
    </SitePage>
  );
}
