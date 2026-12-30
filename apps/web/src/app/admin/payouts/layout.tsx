import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Payouts", "team");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
