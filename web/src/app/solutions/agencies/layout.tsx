import type { Metadata } from "next";

export const metadata: Metadata = { title: "Контролирующим органам", description: "Требования закона к подконтрольным товарам и план контроля видны до прибытия товаров." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
