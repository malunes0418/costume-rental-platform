import { redirect } from "next/navigation";

/** Flagged costumes and reports now live with the rest of the costumes. */
export default function ModerationPage() {
  redirect("/admin/inventory?view=reports");
}
