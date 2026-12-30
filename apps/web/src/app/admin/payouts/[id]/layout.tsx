import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Pay a shop", "team");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
