import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { DashboardThemeShell } from "@/components/DashboardThemeShell";
import { ThemePrehydrateScript } from "@/components/ThemePrehydrateScript";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      <DashboardThemeShell user={user}>{children}</DashboardThemeShell>
      <ThemePrehydrateScript />
    </>
  );
}
