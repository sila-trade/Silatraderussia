import type { Metadata } from "next";

export const metadata: Metadata = { title: "Экспортерам и поставщикам", description: "Правильные документы с первого раза. Подача по защищенной ссылке, учетная запись не нужна." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
