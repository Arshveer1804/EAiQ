import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ChatBot from "@/components/ui/ChatBot";
import { getSessionUser } from "@/lib/auth";
import { SessionProvider } from "@/components/providers/SessionProvider";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "KPMG EAiQ — The AI orchestration layer for managing IT assets",
  description:
    "One knowledge-graph-grounded, auditable view of every asset, risk and change. Observability, AIOps, SRE, ITOM and FinOps for the data center and the IT estate, from the assets to the boardroom.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();
  const canUseAssistant = !!user && user.role !== "restricted";

  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        <SessionProvider role={user?.role ?? null}>
          {children}
          {canUseAssistant && <ChatBot />}
        </SessionProvider>
      </body>
    </html>
  );
}
