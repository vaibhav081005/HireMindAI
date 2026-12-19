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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("hiremind-theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}`,
          }}
        />
      </head>
      <body className="font-sans antialiased bg-[#FAFAFA] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50">
        {children}
      </body>
    </html>
  );
}
