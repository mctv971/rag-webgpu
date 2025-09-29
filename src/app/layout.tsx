import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { RAGErrorBoundary } from "./components/ErrorBoundary";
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
  title: "RAG Chat WebGPU - IA Locale",
  description: "Chat IA avec RAG fonctionnant 100% côté client via WebGPU",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <RAGErrorBoundary>
          {children}
        </RAGErrorBoundary>
      </body>
    </html>
  );
}
