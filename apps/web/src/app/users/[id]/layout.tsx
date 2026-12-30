import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Profile");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
