import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppSidebar } from "@/components/app-sidebar";
import { prisma } from "@/lib/db";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OSTUDIO Prospection",
  description:
    "Fichier de prospection pour prescripteurs matériaux haut de gamme",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pendingCount = await prisma.prospectCandidat
    .count({ where: { statut: "en_attente" } })
    .catch(() => 0);

  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex bg-background text-foreground">
        <TooltipProvider>
          <AppSidebar pendingCount={pendingCount} />
          <main className="flex-1 overflow-auto">{children}</main>
        </TooltipProvider>
      </body>
    </html>
  );
}
