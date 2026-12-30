import type { CostumeDetailResponse } from "@/lib/costumes";
import { pageTitle, readForTitle } from "@/lib/pageTitle";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = /^\d+$/.test(id) ? await readForTitle<CostumeDetailResponse>(`/api/costumes/${id}`) : null;
  return pageTitle(found?.costume.name || "Costume");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
