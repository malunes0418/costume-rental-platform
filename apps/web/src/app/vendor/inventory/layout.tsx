import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Costumes", "shop");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
