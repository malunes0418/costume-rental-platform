import { TeamRow } from "@/components/admin/TeamRow";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import type { AdminDisputeRow } from "@/lib/admin";
import { formatPeso } from "@/lib/money";
import { mainPhoto } from "@/lib/photo";
import { disputeLabel } from "@/lib/teamDesk";
import { manilaDayOf, wordyDay } from "@/lib/wearDate";

export function DisputeRow({ dispute }: { dispute: AdminDisputeRow }) {
  const renter = dispute.renter ?? "The renter";
  const shop = dispute.shop ?? "the shop";
  const by =
    dispute.opened_by === "SHOP"
      ? `${shop} opened this against ${renter}`
      : dispute.opened_by === "RENTER"
        ? `${renter} opened this against ${shop}`
        : `The team opened this for ${renter} and ${shop}`;
  return (
    <TeamRow
      picture={
        <span className="block w-[84px]">
          <CostumePhoto photo={dispute.costume ? mainPhoto(dispute.costume) : null} alt="" />
        </span>
      }
      title={dispute.subject}
      href={`/admin/disputes/${dispute.id}`}
      label={disputeLabel(dispute.status)}
    >
      <p className="m-0">
        {dispute.costume?.name ?? "Costume"}. {by}.
      </p>
      <p className="m-0 text-muted-foreground">
        {dispute.created_at ? wordyDay(manilaDayOf(dispute.created_at)) : ""}
        {dispute.deposit_amount ? `, ${formatPeso(dispute.deposit_amount)} deposit` : ""}
      </p>
    </TeamRow>
  );
}
