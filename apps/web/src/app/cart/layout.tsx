import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Your cart");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
