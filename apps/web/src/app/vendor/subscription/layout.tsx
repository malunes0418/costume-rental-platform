import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Pro membership", "shop");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
