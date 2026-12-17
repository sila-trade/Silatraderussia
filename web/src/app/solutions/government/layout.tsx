import type { Metadata } from "next";

export const metadata: Metadata = { title: "Таможне", description: "Таможня видит партию до прибытия товаров. Решения принимаются в системах таможни." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
