import type { Metadata } from "next";

export const metadata: Metadata = { title: "Экспедиторам и морским агентам", description: "Транспортные документы в досье каждого клиента, коносаменты на бумаге или электронные и деливери-ордер в том же досье." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
