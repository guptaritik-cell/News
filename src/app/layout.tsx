import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ClientLayoutWrapper } from "@/components/layout/ClientLayoutWrapper";
import { ToastProvider } from "@/components/ui/toast";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AI News — News Intelligence Platform",
  description: "AI-powered news intelligence and publishing platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.className} bg-[#0A0A0F] text-white antialiased`}
        style={{ backgroundColor: "#0A0A0F" }}
      >
        <ToastProvider>
          <LoadingScreen />
          <ClientLayoutWrapper>{children}</ClientLayoutWrapper>
        </ToastProvider>
      </body>
    </html>
  );
}
