import type { Metadata } from "next";

export const metadata: Metadata = { title: "Экспедиторам и морским агентам", description: "Коносаменты, авиагрузовые накладные и накладные CMR в досье поставки — при морских, воздушных, автомобильных и железнодорожных перевозках." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
