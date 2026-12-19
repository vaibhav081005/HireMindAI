import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HireMind AI — Explainable AI HR Recruiter Platform",
  description:
    "Batch PDF resume screening with evidence-grounded match scoring, fairness guardrails, candidate comparison, and AI job post generation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#F8FAFC] text-slate-900">
        {children}
      </body>
    </html>
  );
}
