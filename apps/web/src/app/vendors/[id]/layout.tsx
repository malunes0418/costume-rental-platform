import type { VendorPublicProfile } from "@/lib/conversations";
import { pageTitle, readForTitle } from "@/lib/pageTitle";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shop = /^\d+$/.test(id) ? await readForTitle<VendorPublicProfile>(`/api/profiles/vendors/${id}`) : null;
  return pageTitle(shop?.business_name?.trim() || shop?.name?.trim() || "Shop");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
