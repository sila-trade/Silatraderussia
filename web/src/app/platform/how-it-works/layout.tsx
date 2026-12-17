import type { Metadata } from "next";

export const metadata: Metadata = { title: "Как работает Sila", description: "Как досье поставки ведет сделку от заказа до выпуска товаров: кто и что делает на каждом шаге." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
