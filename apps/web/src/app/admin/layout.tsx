import { TeamGate } from "@/components/admin/TeamGate";
import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Waiting", "team");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <TeamGate>{children}</TeamGate>;
}
