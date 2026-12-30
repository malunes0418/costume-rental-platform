import { pageTitle } from "@/lib/pageTitle";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return pageTitle(`Dispute ${id}`, "team");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
