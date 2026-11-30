import type { Metadata } from "next";

export const metadata: Metadata = { title: "Проверить документ", description: "Любой, к кому попал документ Sila, может без учетной записи подтвердить, кто его выдал и что его копия в точности совпадает с подписанной, — по номеру или по самому файлу." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
