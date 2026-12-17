import type { Metadata } from "next";

export const metadata: Metadata = { title: "Как работает Sila", description: "Все участники сделки в одной экосистеме, от заказа до выпуска товаров." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
