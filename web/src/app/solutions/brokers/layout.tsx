import type { Metadata } from "next";

export const metadata: Metadata = { title: "Таможенным представителям", description: "Декларируйте быстрее: все сведения уже проверены. Документы клиентов — в одном досье на каждую поставку, сверяются при поступлении, а проект декларации готов к переносу." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
