import type { Metadata } from "next";
import "./globals.css";
import { EstimateProvider } from "@/components/common/EstimateContext";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "CloudWise — Cloud Service-Model & Cost Advisor",
  description:
    "ABES Engineering College Cloud Hackathon 2026 (25VA302, Problem Statement 2). Analyse workloads, compare cloud costs, and simulate elastic scaling.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
        <EstimateProvider>
          <AppShell>{children}</AppShell>
        </EstimateProvider>
      </body>
    </html>
  );
}
