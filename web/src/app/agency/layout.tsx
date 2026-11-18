import { WorkspaceGuard } from "@/components/guard";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <WorkspaceGuard ws="agency">{children}</WorkspaceGuard>;
}
