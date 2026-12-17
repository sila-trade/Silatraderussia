import type { Metadata } from "next";

export const metadata: Metadata = { title: "Контролирующим органам", description: "Контролирующие органы видят партии подконтрольных товаров до прибытия и заранее планируют досмотр и отбор проб." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
