import type { Metadata } from "next";

export const metadata: Metadata = { title: "Согласие на обработку персональных данных", description: "Согласие на обработку персональных данных в Sila." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
