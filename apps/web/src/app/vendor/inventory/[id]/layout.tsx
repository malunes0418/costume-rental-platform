import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Edit a costume", "shop");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
