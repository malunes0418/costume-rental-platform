import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Your rentals");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
