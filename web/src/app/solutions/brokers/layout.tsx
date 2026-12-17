import type { Metadata } from "next";

export const metadata: Metadata = { title: "Таможенным представителям", description: "Документы приходят проверенными и исправленными: декларация без переделок, та же команда ведет больше клиентов." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
