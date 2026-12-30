import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Users", "team");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
