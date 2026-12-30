import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Settings", "team");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
