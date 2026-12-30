import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Disputes", "team");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
