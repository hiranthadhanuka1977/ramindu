import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { PhoneFrame } from "@/components/PhoneFrame";
import { AuthProvider } from "@/lib/auth";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Ramindu Randeni",
  description: "A guided coaching session with Ramindu Randeni.",
};

export const viewport: Viewport = {
  themeColor: "#100e0c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <AuthProvider>
          <SessionProvider>
            <PhoneFrame>{children}</PhoneFrame>
          </SessionProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
