import { AuthThemeShell } from "@/components/AuthThemeShell";
import { ThemePrehydrateScript } from "@/components/ThemePrehydrateScript";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AuthThemeShell>{children}</AuthThemeShell>
      <ThemePrehydrateScript />
    </>
  );
}
