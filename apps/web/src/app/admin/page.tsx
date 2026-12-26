"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArchiveIcon,
  CalendarIcon,
  ExclamationTriangleIcon,
  PersonIcon,
} from "@radix-ui/react-icons";

import {
  AdminDataTable,
  AdminKpiStrip,
  AdminPageHeader,
  AdminQueueBanner,
  type AdminDataTableColumn,
} from "@/components/admin";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Skeleton } from "@/components/ui/skeleton";
import {
  adminGetModerationQueue,
  adminGetOverview,
  adminListPendingVendors,
  type AdminInventoryItem,
  type AdminOverviewResponse,
  type PendingVendor,
} from "@/lib/admin";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

function fmtSubmitted(d?: string) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function relativeTime(iso?: string) {
  if (!iso) return "";
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return "";
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function houseName(v: PendingVendor) {
  return v.store_name || v.business_name || `House #${v.user_id}`;
}

function houseInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function asVendorList(payload: PendingVendor[] | { data?: PendingVendor[] } | null) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  return payload.data ?? [];
}

function StatusChip({ status }: { status: string }) {
  const s = status?.toUpperCase();
  return (
    <span
      className={cn(
        "rounded-xl border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-widest",
        s === "APPROVED" || s === "ACTIVE"
          ? "border-emerald-400/30 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400"
          : s === "PENDING"
            ? "border-primary/25 bg-brand-coral-soft text-primary"
            : s === "REJECTED"
              ? "border-destructive/20 bg-destructive/5 text-destructive"
              : "border-border bg-muted/50 text-muted-foreground"
      )}
    >
      {status}
    </span>
  );
}

function last7DayLabels() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return d.toLocaleDateString("en-US", { weekday: "narrow" });
  });
}

function MiniBarChart({ data, label }: { data: number[]; label: string }) {
  const max = Math.max(...data, 1);
  const days = last7DayLabels();
  return (
    <div>
      <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
      <div className="flex h-24 items-end gap-1.5">
        {data.map((v, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-[9px] font-semibold tabular-nums text-muted-foreground">
              {v > 0 ? v : ""}
            </span>
            <div
              className="w-full rounded-xl bg-primary/80 transition-all duration-300"
              style={{ height: `${(v / max) * 52}px`, minHeight: v > 0 ? "4px" : "0" }}
            />
            <span className="text-[8px] text-muted-foreground">{days[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [pendingVendors, setPendingVendors] = useState<PendingVendor[]>([]);
  const [flagged, setFlagged] = useState<AdminInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!user || user.role !== "ADMIN") return;
    let cancelled = false;

    Promise.all([
      adminGetOverview(),
      adminListPendingVendors().catch(() => [] as PendingVendor[]),
      adminGetModerationQueue({ tab: "flagged", page: 1, pageSize: 4 }).catch(() => null),
    ])
      .then(([nextOverview, vendors, queue]) => {
        if (cancelled) return;
        setOverview(nextOverview);
        setPendingVendors(asVendorList(vendors));
        setFlagged(((queue?.data as AdminInventoryItem[]) || []).slice(0, 4));
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError("Unable to load platform overview.");
          setOverview(null);
          setPendingVendors([]);
          setFlagged([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, reloadKey]);

  const vendorColumns: AdminDataTableColumn<PendingVendor>[] = useMemo(
    () => [
      {
        key: "house",
        header: "Shop",
        cell: (row) => {
          const name = houseName(row);
          return (
            <div className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-[10px] font-bold uppercase text-foreground">
                {houseInitials(name)}
              </span>
              <span className="font-semibold text-foreground">{name}</span>
            </div>
          );
        },
      },
      {
        key: "applicant",
        header: "Applicant",
        cell: (row) => (
          <span className="text-sm text-foreground">{row.User?.name || row.User?.email || "—"}</span>
        ),
      },
      {
        key: "submitted",
        header: "Submitted",
        cell: (row) => (
          <span className="text-xs text-muted-foreground">{fmtSubmitted(row.created_at)}</span>
        ),
      },
      {
        key: "status",
        header: "Status",
        cell: (row) => <StatusChip status={row.status || "PENDING"} />,
      },
      {
        key: "review",
        header: "Review",
        cell: () => (
          <Link
            href="/admin/vendors"
            className="text-[10px] font-semibold uppercase tracking-widest text-primary hover:underline"
          >
            Review
          </Link>
        ),
      },
    ],
    []
  );

  if (loading) {
    return (
      <div className="space-y-8 p-8">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-48" />
        </div>
        <Skeleton className="h-24 rounded-xl" />
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Skeleton className="col-span-2 h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="p-6 md:p-10">
        <LoadFailure
          title="Admin is unavailable"
          message={loadError || "Unable to load platform overview."}
          onRetry={() => {
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        />
      </div>
    );
  }

  const { queues, kpis, series } = overview;

  return (
    <div className="space-y-8 p-6 md:p-10">
      <AdminPageHeader
        eyebrow="Platform"
        title="Overview"
        description="Review queues and platform activity."
      />

      <AdminQueueBanner
        count={queues.pendingVendors}
        title={`${queues.pendingVendors} vendor application${queues.pendingVendors === 1 ? "" : "s"} waiting for identity review`}
        href="/admin/vendors"
        ctaLabel="Open vendor queue"
      />

      <AdminKpiStrip
        items={[
          {
            key: "pending-vendors",
            label: "Pending vendors",
            value: queues.pendingVendors,
            icon: PersonIcon,
            sub: "Requires review",
            tone: "coral",
          },
          {
            key: "flagged-looks",
            label: "Flagged listings",
            value: queues.flaggedCostumes,
            icon: ExclamationTriangleIcon,
            sub: "Needs attention",
            tone: "amber",
          },
          {
            key: "live-reservations",
            label: "Live reservations",
            value: kpis.activeReservations,
            icon: CalendarIcon,
            sub: "Active bookings",
          },
          {
            key: "pending-payouts",
            label: "Pending payouts",
            value: queues.pendingPayouts,
            icon: ArchiveIcon,
            sub: "In queue",
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-3 xl:col-span-2">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Applications
              </p>
              <h2 className="mt-0.5 font-display text-xl font-semibold text-foreground">
                Recent vendor applications
              </h2>
            </div>
            <Link
              href="/admin/vendors"
              className="text-[10px] font-semibold uppercase tracking-widest text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <AdminDataTable
            columns={vendorColumns}
            rows={pendingVendors}
            rowKey={(row) => row.user_id || row.id}
            emptyTitle="No pending applications"
            emptyDescription="Vendor identity reviews will show up here."
          />
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Moderation
                </p>
                <h2 className="mt-0.5 font-display text-xl font-semibold text-foreground">Needs attention</h2>
              </div>
              <Link
                href="/admin/moderation"
                className="text-[10px] font-semibold uppercase tracking-widest text-primary hover:underline"
              >
                Open drawer
              </Link>
            </div>
            {flagged.length === 0 ? (
              <p className="text-sm text-muted-foreground">No flagged listings right now.</p>
            ) : (
              <ul className="divide-y divide-border">
                {flagged.map((item) => {
                  const when = relativeTime(item.updated_at || item.created_at);
                  return (
                    <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-[10px] font-bold uppercase text-muted-foreground">
                        {houseInitials(item.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] text-muted-foreground">
                          {item.vendor?.business_name || item.vendor?.name || "House"}
                        </p>
                        <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          Flagged listing{when ? ` · ${when}` : ""}
                        </p>
                      </div>
                      <ExclamationTriangleIcon className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <p className="font-display text-xl font-semibold text-foreground">Reservations this week</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {series.reservationsLast7Days.reduce((sum, count) => sum + count, 0)} bookings created in the last 7
              days. Each bar is one day.
            </p>
            <div className="mt-4">
              <MiniBarChart data={series.reservationsLast7Days} label="Last 7 days" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
