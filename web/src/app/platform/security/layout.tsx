import type { Metadata } from "next";

export const metadata: Metadata = { title: "Записи, которым можно доверять", description: "Каждый документ поступает от отправителя, подписывается и сохраняется в истории партии." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
