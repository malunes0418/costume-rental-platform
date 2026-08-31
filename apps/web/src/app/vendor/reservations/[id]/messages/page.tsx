import { redirect } from "next/navigation";

export default async function VendorReservationMessagesRedirect({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/vendor/messages?reservation=${id}`);
}
