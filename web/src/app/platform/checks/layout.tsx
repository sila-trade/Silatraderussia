import type { Metadata } from "next";

export const metadata: Metadata = { title: "Проверка документов", description: "Что Sila проверяет в каждом досье поставки: вес, коды ТН ВЭД, итоги инвойса, грузополучателя, повторно использованные инвойсы, декларируемые товары, происхождение, экспортную декларацию и подписи отправителей." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
