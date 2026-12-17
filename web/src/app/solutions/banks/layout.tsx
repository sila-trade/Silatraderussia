import type { Metadata } from "next";

export const metadata: Metadata = { title: "Банкам", description: "Аккредитивы и инкассо по проверенным документам поставки." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
