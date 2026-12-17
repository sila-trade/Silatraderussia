import type { Metadata } from "next";

export const metadata: Metadata = { title: "Вопросы и ответы", description: "Короткие ответы о Sila для участников сделки и таможни." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
