import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "next-themes";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "e-Tempahan PS-JTM | Sistem Tempahan Bilik Kuliah Pusat Sumber",
  description:
    "Sistem Tempahan Bilik Kuliah Pusat Sumber Jabatan Tenaga Manusia (JTM) — e-Tempahan PS-JTM. Tempah bilik kuliah secara atas talian dengan pengesanan pertindihan automatik dan aliran kelulusan berperingkat.",
  keywords: [
    "JTM",
    "Jabatan Tenaga Manusia",
    "e-Tempahan",
    "Pusat Sumber",
    "Tempahan Bilik Kuliah",
    "Malaysia",
  ],
  authors: [{ name: "Unit Teknologi Maklumat, Pusat Sumber JTM" }],
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ms" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
          <SonnerToaster richColors position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
