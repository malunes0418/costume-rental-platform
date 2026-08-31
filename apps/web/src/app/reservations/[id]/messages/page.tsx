import { redirect } from "next/navigation";

export default async function ReservationMessagesRedirect({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/messages?reservation=${id}`);
}
