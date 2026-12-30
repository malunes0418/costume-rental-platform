import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Audit", "team");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
