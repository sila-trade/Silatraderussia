import type { Metadata } from "next";

export const metadata: Metadata = { title: "Таможне", description: "Таможня видит досье до прибытия товаров." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
