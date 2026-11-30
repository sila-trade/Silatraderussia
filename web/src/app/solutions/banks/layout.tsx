import type { Metadata } from "next";

export const metadata: Metadata = { title: "Банкам", description: "Документы по аккредитиву или инкассо направляются в банк из досье поставки по защищенной ссылке: каждый подписан отправителем и сверен с условиями аккредитива, а проверка и платеж остаются за банком." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
