import type { Metadata } from "next";
import { Figtree, Gabarito } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import { SiteFooter } from "../components/SiteFooter";
import { ConditionalNavbar } from "../components/ConditionalNavbar";
import { ThemeProvider } from "../components/theme-provider";
import { MessengerDock } from "../components/chat/MessengerDock";
import { CartProvider } from "../lib/CartContext";
import { MessengerProvider } from "../lib/MessengerContext";
import { AuthProvider } from "../lib/auth";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const gabarito = Gabarito({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "SnapCos | Costume rentals",
    template: "%s | SnapCos",
  },
  description:
    "Rent costumes from independent shops across Metro Manila. Search by character, size and the day you need it.",
  keywords: ["costume rental", "cosplay", "party costumes", "theatrical costumes"],
  icons: {
    icon: "/icon.png",
    apple: "/brand/snapcos-mark.png",
    shortcut: "/icon.png",
  },
  openGraph: {
    title: "SnapCos | Costume rentals",
    description: "Rent costumes for the day you need them.",
    type: "website",
    images: ["/brand/snapcos-lockup.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "SnapCos | Costume rentals",
    description: "Rent costumes for the day you need them.",
    images: ["/brand/snapcos-lockup.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${gabarito.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <MessengerProvider>
              <CartProvider>
                <ConditionalNavbar />
                <div className="flex flex-1 flex-col">{children}</div>
                <SiteFooter />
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
