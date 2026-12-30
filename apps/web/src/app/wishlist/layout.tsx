import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Saved");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
