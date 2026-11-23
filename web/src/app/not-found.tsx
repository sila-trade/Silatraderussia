"use client";
import Link from "next/link";
import { ArrowRight, CircleHelp, FileStack, ScanSearch } from "lucide-react";
import { Card, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { btnLg } from "@/components/ui";

/** The 404 page: the site's own frame, with the way back and the three pages people most often look for. */
export default function NotFound() {
  const tx = useTx();
  return (
    <SitePage>
      <PageHero crumb={tx("Page not found", "Страница не найдена")}
        title={tx("This page doesn't exist", "Такой страницы нет")}
        sub={tx("The link may be mistyped or out of date. Start from the home page, or go straight to one of these.", "Возможно, ссылка набрана с ошибкой или устарела. Начните с главной страницы или перейдите сразу в один из разделов ниже.")}
        actions={<>
          <Link href="/" className={btnLg.primary}>{tx("Go to the home page", "На главную")}<ArrowRight className="size-4" /></Link>
          <Link href="/contact/" className={btnLg.secondary}>{tx("Talk to us", "Связаться с нами")}</Link>
        </>} />
      <Section tone="white">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card icon={ScanSearch} href="/verify/" title={tx("Verify a document", "Проверить документ")}>{tx("Anyone can verify a Sila document", "Любой может проверить документ, выданный в Sila")}</Card>
          <Card icon={FileStack} href="/platform/shipment-files/" title={tx("Shipment files", "Файлы поставок")}>{tx("Every document a shipment needs, in one file", "Все документы поставки в одном файле")}</Card>
          <Card icon={CircleHelp} href="/faq/" title={tx("Questions and answers", "Вопросы и ответы")}>{tx("Answers for every party on a shipment", "Ответы для каждого участника поставки")}</Card>
        </div>
      </Section>
    </SitePage>
  );
}
