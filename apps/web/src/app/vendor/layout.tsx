import { ShopGate } from "@/components/shop/ShopGate";
import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Today", "shop");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ShopGate>{children}</ShopGate>;
}
