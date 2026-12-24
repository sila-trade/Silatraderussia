import type { Metadata } from "next";

export const metadata: Metadata = { title: "Экспортёрам и поставщикам", description: "Требования покупателя известны с заказа, документы проверены до отправки, оплата по аккредитиву без отклонённых комплектов." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
