import { requireAdmin } from "@/lib/auth";

export default async function GestaoLayout({ children }: LayoutProps<"/gestao">) {
  await requireAdmin();
  return <>{children}</>;
}
