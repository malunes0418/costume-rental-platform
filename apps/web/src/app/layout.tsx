import type { Metadata } from "next";
import { Libre_Franklin, Source_Sans_3 } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import { ConditionalNavbar } from "../components/ConditionalNavbar";
import { ThemeProvider } from "../components/theme-provider";
import { MessengerDock } from "../components/chat/MessengerDock";
import { CartProvider } from "../lib/CartContext";
import { MessengerProvider } from "../lib/MessengerContext";
import { AuthProvider } from "../lib/auth";
import "./globals.css";

const sourceSans = Source_Sans_3({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const libreFranklin = Libre_Franklin({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "SnapCos — Costume rentals",
    template: "%s | SnapCos",
  },
  description:
    "Rent costumes by size, theme, and budget. Book with the shop that owns them.",
  keywords: ["costume rental", "cosplay", "party costumes", "theatrical costumes"],
  icons: {
    icon: "/icon.png",
    apple: "/brand/snapcos-mark.png",
    shortcut: "/icon.png",
  },
  openGraph: {
    title: "SnapCos — Costume rentals",
    description: "Rent costumes by size, theme, and budget.",
    type: "website",
    images: ["/brand/snapcos-lockup.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "SnapCos — Costume rentals",
    description: "Rent costumes by size, theme, and budget.",
    images: ["/brand/snapcos-lockup.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${sourceSans.variable} ${libreFranklin.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <MessengerProvider>
              <CartProvider>
                <ConditionalNavbar />
                <div className="flex flex-1 flex-col">{children}</div>
                <Toaster position="top-right" />
                <MessengerDock />
              </CartProvider>
            </MessengerProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
