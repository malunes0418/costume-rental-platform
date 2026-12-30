import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Your news");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
