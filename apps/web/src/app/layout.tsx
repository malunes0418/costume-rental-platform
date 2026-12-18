import type { Metadata } from "next";
import { Host_Grotesk, Source_Sans_3 } from "next/font/google";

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

const hostGrotesk = Host_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "SnapCos - Premium Costume Rentals",
    template: "%s | SnapCos",
  },
  description:
    "Snap into character. Browse looks by size, theme, and budget, then book with the house that owns them.",
  keywords: ["costume rental", "cosplay", "party costumes", "theatrical costumes"],
  icons: {
    icon: "/icon.png",
    apple: "/brand/snapcos-mark.png",
    shortcut: "/icon.png",
  },
  openGraph: {
    title: "SnapCos - Premium Costume Rentals",
    description: "Snap into character. Browse looks by size, theme, and budget.",
    type: "website",
    images: ["/brand/snapcos-lockup.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "SnapCos - Premium Costume Rentals",
    description: "Snap into character. Browse looks by size, theme, and budget.",
    images: ["/brand/snapcos-lockup.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${sourceSans.variable} ${hostGrotesk.variable} h-full`}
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
                <Toaster position="top-right" />
                <div
                  aria-hidden="true"
                  style={{
                    position: "fixed",
                    inset: 0,
                    pointerEvents: "none",
                    zIndex: 9999,
                    opacity: 0.025,
                    backgroundImage:
                      "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")",
                    backgroundRepeat: "repeat",
                    backgroundSize: "128px",
                  }}
                />
                <MessengerDock />
              </CartProvider>
            </MessengerProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
