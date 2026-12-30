import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Shops", "team");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
