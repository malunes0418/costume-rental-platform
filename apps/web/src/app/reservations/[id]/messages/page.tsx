import { redirect } from "next/navigation";

export default async function ReservationMessagesRedirect({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    redirect("/messages");
  }
  redirect(`/messages?reservation=${id}`);
}
