import type { Metadata } from "next";

export const metadata: Metadata = { title: "Таможне", description: "Sila для таможни: инструменты для должностных лиц без интеграции. Решение таможни остается в вашей собственной системе." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
