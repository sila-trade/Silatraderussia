import type { Metadata } from "next";

export const metadata: Metadata = { title: "Аналитика", description: "Аналитика на основе каждой поставки для государства, таможни и контролирующих органов, а также для бизнеса." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
