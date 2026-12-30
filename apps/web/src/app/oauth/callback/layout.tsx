import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Logging you in");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
