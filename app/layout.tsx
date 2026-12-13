import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { auth } from "@/auth";
import StoreProvider from "@/lib/store/StoreProvider";
// Optional: only needed if you use `useSession()` in client components
// import { SessionProvider } from "next-auth/react";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Todo App",
  description: "Next.js + Drizzle + SQLite",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  const initialUser = session?.user
    ? {
        id: Number(session.user.id),
        username: session.user.name ?? "",
        email: session.user.email ?? "",
      }
    : null;

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <StoreProvider initialUser={initialUser}>
          {children}
        </StoreProvider>
      </body>
    </html>
  );
}