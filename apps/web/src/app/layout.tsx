import type { Metadata, Viewport } from "next";
import { Red_Hat_Text, Tilt_Warp } from "next/font/google";

import { MessengerDock } from "@/components/chat/MessengerDock";
import { RenterShell } from "@/components/shell/RenterShell";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/CartContext";
import { MessengerProvider } from "@/lib/MessengerContext";
import { SavedProvider } from "@/lib/SavedContext";
import "./globals.css";

const text = Red_Hat_Text({
  variable: "--font-text",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"]
});

const display = Tilt_Warp({
  variable: "--font-tilt",
  subsets: ["latin", "latin-ext"],
  weight: "400"
});

export const metadata: Metadata = {
  title: {
    default: "SnapCos, costume rental in the Philippines",
    template: "%s | SnapCos",
  },
  description:
    "Pick the day you want to be someone else. Rent costumes from shops across the Philippines, delivered the day before.",
  keywords: ["costume rental", "cosplay", "party costumes", "theatrical costumes"],
  icons: {
    icon: "/icon.png",
    apple: "/brand/snapcos-mark.png",
    shortcut: "/icon.png",
  },
  openGraph: {
    title: "SnapCos, costume rental in the Philippines",
    description: "Pick the day you want to be someone else.",
    type: "website",
    images: ["/brand/snapcos-lockup.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "SnapCos, costume rental in the Philippines",
    description: "Pick the day you want to be someone else.",
    images: ["/brand/snapcos-lockup.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f36b5a",
  colorScheme: "light"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${text.variable} ${display.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <MessengerProvider>
            <CartProvider>
              <SavedProvider>
                <RenterShell>{children}</RenterShell>
                <Toaster position="top-center" />
                <MessengerDock />
              </SavedProvider>
            </CartProvider>
          </MessengerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
