import type { Metadata } from "next";

export const metadata: Metadata = { title: "Досье поставок", description: "Все документы, нужные для поставки, кто представляет каждый и к какому сроку: участники подают их в одно досье, и каждый проверяется при поступлении." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
