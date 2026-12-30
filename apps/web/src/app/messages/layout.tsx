import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Messages");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
