import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Open a shop");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
