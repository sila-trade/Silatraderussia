"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FileCheck2, ShieldCheck } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { LIVE } from "@/lib/mode";
import { LiveVerifyBox } from "./live-verify";
import { VerifyBox } from "./verify-box";

// Sila Verify: public verification of a document, no sign-in, on the public site.
export default function Verify() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ice" />}>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const tx = useTx();
  const sp = useSearchParams();
  const q = sp.get("q") ?? sp.get("fp") ?? "";
  return (
    <SitePage>
      <PageHero crumb={tx("Verify a document", "Проверить документ")}
        title={tx("Know a document is genuine before you act on it", "Убедитесь в подлинности документа, прежде чем на него опираться")}
        sub={tx("Anyone a Sila document reaches can confirm who issued it and that their copy is exactly what was signed, with no account.", "Любой, к кому попал документ Sila, может без учетной записи подтвердить, кто его выдал и что его копия в точности совпадает с подписанной.")} />

      <section data-show="verify" className="mx-auto -mt-4 max-w-[1240px] px-5 pb-12 sm:px-8 sm:pb-16 lg:pb-20">
        {LIVE ? <LiveVerifyBox initial={q} /> : <VerifyBox initial={q} />}
      </section>

      <Section tone="white" title={tx("Two checks", "Две проверки")}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card icon={ShieldCheck} title={tx("Is it real?", "Документ подлинный?")}>{tx("Its number shows who sent it, when, and whether a newer version exists. Who signed it shows when you check its PDF.", "По номеру видно, кто отправил документ, когда и есть ли более новая версия. Кто подписал — видно по PDF-файлу.")}</Card>
          <Card icon={FileCheck2} title={tx("Is my copy unchanged?", "Моя копия не изменена?")}>{tx("Its PDF is compared with the file that was signed, by its fingerprint. The file stays on your device.", "PDF-файл сравнивается с подписанным файлом по цифровому отпечатку. Файл остается на вашем устройстве.")}</Card>
        </div>
        <p className="mt-6 max-w-3xl text-small text-muted">{tx("Verification shows who sent a document and that it hasn't changed. It doesn't prove that what the document says is correct.", "Проверка показывает, кто отправил документ и что он не изменялся. Она не доказывает, что содержание документа верно.")}</p>
      </Section>

      <CtaBand title={tx("Verifying documents for a bank or customs?", "Проверяете документы для банка или таможни?")} sub={tx("We show you how it fits the way you check documents today.", "Покажем, как это вписывается в ваш нынешний порядок проверки документов.")} />
    </SitePage>
  );
}
