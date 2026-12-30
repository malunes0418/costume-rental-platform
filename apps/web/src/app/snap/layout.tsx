import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Snap a costume");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
