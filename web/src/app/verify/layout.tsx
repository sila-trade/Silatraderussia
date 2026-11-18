import type { Metadata } from "next";

export const metadata: Metadata = { title: "Verify a document", description: "Anyone a Sila document reaches can confirm who issued it and that their copy is exactly what was signed, by its number or the file itself, with no account." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
