import type { Metadata } from "next";

export const metadata: Metadata = { title: "Импортерам", description: "Все документы поставки в одном досье: что нужно для каждой поставки, от поставщика, экспедитора и таможенного представителя; недостающее и несоответствия видны до прибытия товаров." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
