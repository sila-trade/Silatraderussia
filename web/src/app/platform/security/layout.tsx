import type { Metadata } from "next";

export const metadata: Metadata = { title: "Безопасность и доверие", description: "Торговые записи, которые никто не может переписать: цифровой отпечаток каждого документа при подписании, каждое действие связано с предыдущим, а цепочка закреплена в публичном блокчейне с независимой отметкой времени." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
