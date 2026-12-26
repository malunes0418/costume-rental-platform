"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ImageIcon,
  Pencil1Icon as Pencil,
  RocketIcon,
  TrashIcon as Trash,
} from "@radix-ui/react-icons";
import { toast } from "sonner";

import { AddCostumeModal } from "@/components/AddCostumeModal";
import { CostumeCardSkeleton } from "@/components/CostumeCard";
import { EditCostumeModal } from "@/components/EditCostumeModal";
import { VendorFulfillmentStudio } from "@/components/VendorFulfillmentStudio";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveApiAsset } from "@/lib/assets";
import { type VendorFulfillmentSettings } from "@/lib/fulfillment";
import { getCostumePricingSummary } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import {
  deleteVendorCostume,
  getVendorFulfillmentSettings,
  getVendorProfile,
  listVendorCostumes,
  publishVendorCostume,
  type VendorCostume,
  type VendorProfile,
  unpublishVendorCostume,
} from "@/lib/vendor";

type StatusFilter = "all" | "draft" | "active" | "moderated";

function resolveImage(costume: VendorCostume): string {
  const images = costume.CostumeImages || [];
  const primary = images.find((image) => image.is_primary) || images[0];
  if (!primary) return "";
  return resolveApiAsset(primary.image_url);
}

function statusPill(status: VendorCostume["status"]) {
  const classes =
    status === "ACTIVE"
      ? "border-emerald-400/40 bg-emerald-50/50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
      : status === "DRAFT"
        ? "border-accent/30 bg-brand-gold-soft text-foreground"
        : status === "FLAGGED"
          ? "border-amber-400/40 bg-amber-50/50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400"
          : "border-destructive/30 bg-destructive/5 text-destructive";

  return (
    <span
      className={cn(
        "inline-flex rounded-xl border px-2 py-1 text-[9px] font-semibold uppercase tracking-widest",
        classes
      )}
    >
      {status}
    </span>
  );
}

function costumeStatusMeta(status: VendorCostume["status"]): {
  label: string;
  tone: "live" | "draft" | "flagged" | "hidden";
} {
  if (status === "ACTIVE") return { label: "Live", tone: "live" };
  if (status === "DRAFT") return { label: "Draft", tone: "draft" };
  if (status === "FLAGGED") return { label: "Flagged", tone: "flagged" };
  return { label: "Hidden", tone: "hidden" };
}

function ListingActions({
  costume,
  canPublish,
  onEdit,
  onDelete,
  onPublish,
  onUnpublish,
}: {
  costume: VendorCostume;
  canPublish: boolean;
  onEdit: (costume: VendorCostume) => void;
  onDelete: (costumeId: number) => void;
  onPublish: (costumeId: number) => void;
  onUnpublish: (costumeId: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={() => onEdit(costume)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-[10px] font-semibold uppercase tracking-widest text-foreground transition-colors hover:bg-muted"
      >
        <Pencil className="size-3" />
        Edit
      </button>

      {costume.status === "DRAFT" && canPublish ? (
        <button
          type="button"
          onClick={() => onPublish(costume.id)}
          className="hover-snap inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[10px] font-semibold uppercase tracking-widest text-primary-foreground shadow-coral transition-colors hover:bg-primary/90"
        >
          Publish
        </button>
      ) : null}

      {costume.status === "ACTIVE" && canPublish ? (
        <button
          type="button"
          onClick={() => onUnpublish(costume.id)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-[10px] font-semibold uppercase tracking-widest text-foreground transition-colors hover:bg-muted"
        >
          Return to draft
        </button>
      ) : null}

      <button
        type="button"
        onClick={() => onDelete(costume.id)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-destructive/30 px-3 text-[10px] font-semibold uppercase tracking-widest text-destructive transition-colors hover:bg-destructive/10"
      >
        <Trash className="size-3" />
        Delete
      </button>
    </div>
  );
}

function InventoryRow({
  costume,
  canPublish,
  onEdit,
  onDelete,
  onPublish,
  onUnpublish,
}: {
  costume: VendorCostume;
  canPublish: boolean;
  onEdit: (costume: VendorCostume) => void;
  onDelete: (costumeId: number) => void;
  onPublish: (costumeId: number) => void;
  onUnpublish: (costumeId: number) => void;
}) {
  const status = costumeStatusMeta(costume.status);
  const pricing = getCostumePricingSummary(costume);
  const image = resolveImage(costume);

  return (
    <tr className="border-t border-border align-middle">
      <td className="px-4 py-3">
        <Link href={`/costumes/${costume.id}`} className="flex items-center gap-3">
          <span className="relative size-10 shrink-0 overflow-hidden rounded-md bg-muted">
            {image ? (
              <img src={image} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-muted-foreground/40">
                <ImageIcon className="size-4" />
              </span>
            )}
          </span>
          <span className="font-medium text-foreground">{costume.name}</span>
        </Link>
      </td>
      <td className="px-4 py-3 text-sm text-muted-foreground">{status.label}</td>
      <td className="px-4 py-3 text-sm text-foreground">
        ₱{pricing.amount.toLocaleString()}
        <span className="ml-1 text-xs text-muted-foreground">{pricing.label}</span>
      </td>
      <td className="px-4 py-3">
        <ListingActions
          costume={costume}
          canPublish={canPublish}
          onEdit={onEdit}
          onDelete={onDelete}
          onPublish={onPublish}
          onUnpublish={onUnpublish}
        />
      </td>
    </tr>
  );
}

export default function VendorInventoryPage() {
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [costumes, setCostumes] = useState<VendorCostume[]>([]);
  const [fulfillmentSettings, setFulfillmentSettings] = useState<VendorFulfillmentSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCostume, setSelectedCostume] = useState<VendorCostume | null>(null);
  const [costumePendingDelete, setCostumePendingDelete] = useState<VendorCostume | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState("_newest");
  const [fulfillmentOpen, setFulfillmentOpen] = useState(false);

  const refresh = useCallback(async () => {
    const [vendorProfile, costumeList, settings] = await Promise.all([
      getVendorProfile(),
      listVendorCostumes(),
      getVendorFulfillmentSettings(),
    ]);
    setProfile(vendorProfile);
    setCostumes(costumeList);
    setFulfillmentSettings(settings);
  }, []);

  useEffect(() => {
    async function fetchData() {
      try {
        await refresh();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load inventory.");
      } finally {
        setLoading(false);
      }
    }

    void fetchData();
  }, [refresh]);

  useEffect(() => {
    const fulfillmentParam = new URLSearchParams(window.location.search).get("fulfillment");
    if (fulfillmentParam === "1" || fulfillmentParam === "open") {
      setFulfillmentOpen(true);
    }
  }, []);

  const grouped = useMemo(() => {
    return {
      drafts: costumes.filter((costume) => costume.status === "DRAFT"),
      active: costumes.filter((costume) => costume.status === "ACTIVE"),
      moderated: costumes.filter(
        (costume) => costume.status === "HIDDEN" || costume.status === "FLAGGED"
      ),
    };
  }, [costumes]);

  const visibleCostumes = useMemo(() => {
    const list =
      statusFilter === "draft"
        ? grouped.drafts
        : statusFilter === "active"
          ? grouped.active
          : statusFilter === "moderated"
            ? grouped.moderated
            : costumes;

    const ranked = [...list];
    if (sort === "price_asc") {
      ranked.sort((a, b) => getCostumePricingSummary(a).amount - getCostumePricingSummary(b).amount);
    } else if (sort === "price_desc") {
      ranked.sort((a, b) => getCostumePricingSummary(b).amount - getCostumePricingSummary(a).amount);
    } else {
      ranked.sort(
        (a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime()
      );
    }
    return ranked;
  }, [statusFilter, grouped, costumes, sort]);

  const visibleCount = visibleCostumes.length;

  function handleDeleteRequest(costumeId: number) {
    const costume = costumes.find((item) => item.id === costumeId) ?? null;
    setCostumePendingDelete(costume);
  }

  async function handleConfirmDelete() {
    if (!costumePendingDelete) return;

    setDeleteSubmitting(true);
    try {
      const result = await deleteVendorCostume(costumePendingDelete.id);
      toast.success(result.message);
      setCostumePendingDelete(null);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete listing.");
    } finally {
      setDeleteSubmitting(false);
    }
  }

  async function handlePublish(costumeId: number) {
    try {
      await publishVendorCostume(costumeId);
      toast.success("Listing published.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to publish listing.");
    }
  }

  async function handleUnpublish(costumeId: number) {
    try {
      await unpublishVendorCostume(costumeId);
      toast.success("Listing returned to draft.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update listing.");
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 pb-24 pt-12">
        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <Skeleton className="h-3 w-28 rounded-full" />
            <Skeleton className="h-10 w-64 rounded-xl" />
            <Skeleton className="h-4 w-full max-w-md rounded-full" />
          </div>
          <Skeleton className="h-11 w-36 rounded-md" />
        </div>

        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-24 rounded-full" />
          ))}
        </div>

        <Skeleton className="mt-4 h-12 w-full rounded-xl" />

        <div className="marketplace-card-grid mt-8 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 md:gap-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <CostumeCardSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  if (!profile?.canManageDrafts) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 pb-24 pt-12">
        <div className="max-w-xl space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">
            Collection
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            Inventory opens after you apply
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Submit a vendor application first. Once your shop is in review, you can build private drafts here.
          </p>
          <Link
            href="/vendor/apply"
            className="hover-snap inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-xs font-semibold uppercase tracking-widest text-primary-foreground shadow-coral transition-colors hover:bg-primary/90"
          >
            Start application
          </Link>
        </div>
      </div>
    );
  }

  const needsPayment = profile.blockingReasons.includes("PAYMENT_DETAILS_REQUIRED");

  const statusChips = [
    {
      value: "all" as const,
      label: "All",
      count: costumes.length,
      idle: "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground",
    },
    {
      value: "active" as const,
      label: "Live",
      count: grouped.active.length,
      idle: "border-emerald-400/40 text-emerald-700 hover:bg-emerald-50/50 dark:text-emerald-400 dark:hover:bg-emerald-950/20",
    },
    {
      value: "draft" as const,
      label: "Draft",
      count: grouped.drafts.length,
      idle: "border-accent/40 text-foreground hover:bg-brand-gold-soft",
    },
    {
      value: "moderated" as const,
      label: "Moderated",
      count: grouped.moderated.length,
      idle: "border-amber-400/40 text-amber-700 hover:bg-amber-50/50 dark:text-amber-400 dark:hover:bg-amber-950/20",
    },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-6 pb-24 pt-12">
      <header className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-xl space-y-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Listings
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Drafts stay private. Live listings appear in the catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setFulfillmentOpen(true)}
            className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Fulfillment settings
          </button>
          <AddCostumeModal
            triggerLabel="Add listing"
            onSuccess={refresh}
            disabled={!profile.canManageDrafts}
            vendorSettings={fulfillmentSettings}
          />
        </div>
      </header>

      {!profile.canPublish && needsPayment ? (
        <div className="mb-8 max-w-3xl rounded-xl border border-amber-400/40 bg-amber-50/50 px-5 py-4 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">
            <RocketIcon className="size-3.5" />
            Payment details required
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Publishing is locked until you add at least one active payment method in settings.
          </p>
          <Link
            href="/vendor/settings"
            className="mt-3 inline-flex h-10 items-center rounded-md bg-primary px-5 text-[10px] font-semibold uppercase tracking-widest text-primary-foreground shadow-coral transition-colors hover:bg-primary/90"
          >
            Add payment details
          </Link>
        </div>
      ) : !profile.canPublish ? (
        <div className="mb-8 max-w-3xl rounded-xl border border-border bg-muted/30 px-5 py-4">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            <RocketIcon className="size-3.5" />
            Draft mode
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Your shop is still under review. You can save drafts now. Only approved shops can publish and receive reservations.
          </p>
        </div>
      ) : null}

      <div className="mt-8 space-y-4">
        {costumes.length > 0 ? (
          <>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Status filter">
              {statusChips.map(({ value, label, count, idle }) => {
                const selected = statusFilter === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setStatusFilter(value)}
                    aria-pressed={selected}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-widest transition-colors",
                      selected
                        ? "border-primary bg-brand-coral-soft text-primary shadow-coral ring-2 ring-primary/30"
                        : idle
                    )}
                  >
                    {label}
                    <span className={cn("tabular-nums", selected ? "text-primary" : "opacity-80")}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {visibleCount} of {costumes.length} listing{costumes.length === 1 ? "" : "s"}
              </p>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                Sort
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="h-9 rounded-md border border-border bg-card px-2 text-sm text-foreground"
                >
                  <option value="_newest">Newest</option>
                  <option value="price_asc">Price: low to high</option>
                  <option value="price_desc">Price: high to low</option>
                </select>
              </label>
            </div>
          </>
        ) : null}

        {costumes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card px-8 py-14 text-center">
            <p className="font-display text-2xl font-semibold text-foreground md:text-3xl">
              No listings yet
            </p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              Start with a private draft. Add photography and details, then publish when it feels ready.
            </p>
          </div>
        ) : visibleCostumes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card px-8 py-14 text-center">
            <p className="text-lg font-semibold text-foreground">No listings in this filter</p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              Try another status chip — drafts stay private. Live listings appear in the catalog.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Product</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Price</th>
                  <th className="px-4 py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleCostumes.map((costume) => (
                  <InventoryRow
                    key={costume.id}
                    costume={costume}
                    canPublish={profile.canPublish}
                    onEdit={setSelectedCostume}
                    onDelete={handleDeleteRequest}
                    onPublish={handlePublish}
                    onUnpublish={handleUnpublish}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={fulfillmentOpen} onOpenChange={setFulfillmentOpen}>
        <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col gap-0 overflow-hidden border-border bg-background p-0 sm:max-w-3xl">
          <DialogHeader className="shrink-0 space-y-3 border-b border-border px-6 py-5 text-left sm:px-8 sm:py-6">
            <DialogTitle className="font-display text-2xl font-semibold text-foreground">
              Fulfillment settings
            </DialogTitle>
            <DialogDescription className="max-w-[58ch] text-sm leading-6 text-muted-foreground">
              Set delivery defaults, service areas, and fees that apply to bookings from this shop.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
            <VendorFulfillmentStudio
              settings={fulfillmentSettings}
              onSaved={setFulfillmentSettings}
              layout="dialog"
            />
          </div>
        </DialogContent>
      </Dialog>

      <EditCostumeModal
        costume={selectedCostume}
        onClose={() => setSelectedCostume(null)}
        onSuccess={refresh}
        vendorSettings={fulfillmentSettings}
      />

      <Dialog
        open={!!costumePendingDelete}
        onOpenChange={(open: boolean) => {
          if (!open && !deleteSubmitting) {
            setCostumePendingDelete(null);
          }
        }}
      >
        <DialogContent className="overflow-hidden border-border bg-background p-0 sm:max-w-2xl">
          {costumePendingDelete ? (
            <>
              {(() => {
                const pricingSummary = getCostumePricingSummary(costumePendingDelete);
                return (
                  <div className="grid gap-0 sm:grid-cols-[minmax(0,232px)_minmax(0,1fr)]">
                    <div className="relative border-b border-border bg-muted/40 sm:border-b-0 sm:border-r">
                      {resolveImage(costumePendingDelete) ? (
                        <img
                          src={resolveImage(costumePendingDelete)}
                          alt={costumePendingDelete.name}
                          className="h-48 w-full object-cover sm:h-full sm:min-h-[320px]"
                        />
                      ) : (
                        <div className="flex h-48 items-center justify-center text-muted-foreground/30 sm:h-full sm:min-h-[320px]">
                          <ImageIcon className="size-12" />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col">
                      <DialogHeader className="space-y-4 px-6 pb-0 pt-6 sm:px-8 sm:pt-8">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                            Delete listing
                          </p>
                          {statusPill(costumePendingDelete.status)}
                        </div>

                        <div className="space-y-3">
                          <DialogTitle className="font-display text-2xl font-semibold leading-tight text-foreground sm:text-3xl">
                            Remove this piece from inventory?
                          </DialogTitle>
                          <DialogDescription className="max-w-[52ch] text-sm leading-6 text-muted-foreground">
                            We will permanently remove this listing only if it has never been part of a reservation. If it
                            has booking history, we will archive it so past records stay intact.
                          </DialogDescription>
                        </div>
                      </DialogHeader>

                      <div className="space-y-6 px-6 py-6 sm:px-8 sm:py-8">
                        <div className="rounded-xl border border-border bg-muted/20 p-4">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="min-w-0 space-y-2">
                              <p className="truncate font-display text-2xl font-semibold text-foreground">
                                {costumePendingDelete.name}
                              </p>
                              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                {[costumePendingDelete.category, costumePendingDelete.size]
                                  .filter(Boolean)
                                  .join(" / ") || "Curated piece"}
                              </p>
                            </div>
                            <div className="text-left sm:text-right">
                              <p className="font-display text-2xl font-semibold text-primary">
                                ₱{pricingSummary.amount.toLocaleString()}
                              </p>
                              <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                                {pricingSummary.label}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-border bg-background px-4 py-4">
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                              If untouched
                            </p>
                            <p className="mt-2 text-sm leading-6 text-foreground">
                              The listing is removed completely from inventory.
                            </p>
                          </div>
                          <div className="rounded-xl border border-border bg-background px-4 py-4">
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                              If previously reserved
                            </p>
                            <p className="mt-2 text-sm leading-6 text-foreground">
                              The listing is archived and hidden, while reservation history remains visible.
                            </p>
                          </div>
                        </div>
                      </div>

                      <DialogFooter className="border-t border-border bg-muted/10 px-6 py-5 sm:px-8">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setCostumePendingDelete(null)}
                          disabled={deleteSubmitting}
                          className="h-10 rounded-xl px-5 text-[10px] font-semibold uppercase tracking-widest"
                        >
                          Keep listing
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => void handleConfirmDelete()}
                          disabled={deleteSubmitting}
                          className="h-10 rounded-xl px-5 text-[10px] font-semibold uppercase tracking-widest"
                        >
                          {deleteSubmitting ? "Processing…" : "Delete or archive"}
                        </Button>
                      </DialogFooter>
                    </div>
                  </div>
                );
              })()}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
