import type { Metadata } from "next";

export const metadata: Metadata = { title: "Аналитика", description: "Аналитика по всему импорту для государства, таможни, контролирующих органов и бизнеса." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
