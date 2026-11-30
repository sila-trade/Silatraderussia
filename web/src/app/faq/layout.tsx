import type { Metadata } from "next";

export const metadata: Metadata = { title: "Вопросы и ответы", description: "Ответы о Sila для импортеров, экспортеров, экспедиторов, таможенных представителей, банков и таможни." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
