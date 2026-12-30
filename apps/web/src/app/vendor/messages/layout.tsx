import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Messages", "shop");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
