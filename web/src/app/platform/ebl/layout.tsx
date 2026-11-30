import type { Metadata } from "next";

export const metadata: Metadata = { title: "Электронные коносаменты", description: "Электронный коносамент в досье поставки: кто его держатель, каждая передача и деливери-ордер." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
