"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarIcon as CalendarDays } from "@radix-ui/react-icons";

import { ActiveReservationCard } from "@/components/reservations/ActiveReservationCard";
import { CartWorkflowActs } from "@/components/reservations/CartWorkflowActs";
import { CollectionToolbar } from "@/components/reservations/CollectionToolbar";
import { ReservationsHero } from "@/components/reservations/ReservationsHero";
import {
  ReservationsPageSkeleton,
  resolveReservationsSkeletonVariant,
  type ReservationsSkeletonVariant
} from "@/components/reservations/ReservationsPageSkeleton";
import { ReservationsSidebar } from "@/components/reservations/ReservationsSidebar";
import { SavedCartItem } from "@/components/reservations/SavedCartItem";
import type { ViewMode } from "@/components/marketplace/ResultsToolbar";
import { VendorCartSetupModal } from "@/components/VendorCartSetupModal";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ApiError } from "../../lib/api";
import { createPayMongoCheckout, syncPayMongoCheckout } from "@/lib/paymongo";
import { useAuth } from "../../lib/auth";
import { useCart } from "../../lib/CartContext";
import {
  cancelReservation,
  confirmReservationReceived,
  initiateReservationReturn,
  isCartReservationDraft,
  listSavedLocations,
  myPayments,
  myReservations,
  removeReservation,
  uploadReservationAdjustmentPayment,
  type Payment,
  type ReservationWithItems
} from "../../lib/account";
import {
  cartHousePayState,
  groupCartReservationsByVendor,
  getCartDraftStatusMeta,
  getCartWorkflowStep,
  housePayTotals,
  isCartReservationReadyToPay,
  isCartReservationSelectable
} from "../../lib/cart";
import { formatPeso } from "../../lib/money";
import { FULFILLMENT_METHOD_LABELS, type ReservationAdjustment, type SavedLocation } from "@/lib/fulfillment";
import { countRentalDaysInclusive } from "../../lib/pricing";
import { paginateSlice, resolvePageSize } from "../../lib/paginate";
import {
  formatReservationDate,
  hasActivePaymentForReservation,
  primaryImage
} from "../../lib/reservationDisplay";
import { cn } from "@/lib/utils";

const actionLabelClass = "text-[10px] font-semibold uppercase tracking-widest";
const LAYOUT_HINT_KEY = "reservations-layout-hint";

function readLayoutHint(): ReservationsSkeletonVariant {
  if (typeof window === "undefined") return "active";
  try {
    const value = sessionStorage.getItem(LAYOUT_HINT_KEY);
    if (value === "empty" || value === "cart" || value === "active" || value === "both") {
      return value;
    }
    // Migrate older two-state hints.
    if (value === "populated") return "active";
    return "active";
  } catch {
    return "active";
  }
}

function writeLayoutHint(variant: ReservationsSkeletonVariant) {
  try {
    sessionStorage.setItem(LAYOUT_HINT_KEY, variant);
  } catch {
    // Ignore storage failures (private mode, quota, etc.).
  }
}

function looksReadyCopy(count: number) {
  return count === 1 ? "1 look ready" : `${count} looks ready`;
}

function lookNeedsDatesCopy(count: number) {
  return count === 1 ? "1 look needs dates" : `${count} looks need dates`;
}

function cartVendorIsVerified(items: ReservationWithItems[]) {
  const owner = items[0]?.items?.[0]?.Costume?.owner as { vendor_status?: string | null } | undefined;
  return owner?.vendor_status === "APPROVED";
}

function cartItemDeliveryLine(reservation: ReservationWithItems) {
  const fulfillment = reservation.fulfillment;
  if (!fulfillment) return null;
  const method =
    fulfillment.delivery_provider === "LALAMOVE"
      ? "Lalamove"
      : FULFILLMENT_METHOD_LABELS[fulfillment.outbound_method];
  const city = fulfillment.outbound_location_snapshot?.city;
  return city ? `${method}, ${city}` : method;
}

export default function ReservationsPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { openCart, refreshKey, triggerRefresh } = useCart();
  const router = useRouter();

  const [reservations, setReservations] = useState<ReservationWithItems[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [layoutHint, setLayoutHint] = useState<ReservationsSkeletonVariant>(() => readLayoutHint());
  const [adjustmentFiles, setAdjustmentFiles] = useState<Record<number, File | null>>({});
  const [uploadingAdjustmentId, setUploadingAdjustmentId] = useState<number | null>(null);
  const [handoffFiles, setHandoffFiles] = useState<Record<number, File | null>>({});
  const [handoffActionId, setHandoffActionId] = useState<number | null>(null);
  const [vendorSetup, setVendorSetup] = useState<{
    vendorName: string;
    reservations: ReservationWithItems[];
  } | null>(null);
  const [selectedCartIds, setSelectedCartIds] = useState<Set<number>>(new Set());
  const [cartView, setCartView] = useState<ViewMode>("list");
  const [cartPageSize, setCartPageSize] = useState("8");
  const [cartVendorPages, setCartVendorPages] = useState<Record<number, number>>({});
  const [activePage, setActivePage] = useState(0);
  const [activePageSize, setActivePageSize] = useState("8");
  const [removingCartId, setRemovingCartId] = useState<number | null>(null);

  const cartGroupsByVendor = useMemo(() => groupCartReservationsByVendor(reservations), [reservations]);

  const cartVendorGroups = useMemo(() => Array.from(cartGroupsByVendor.entries()), [cartGroupsByVendor]);

  const activeReservations = useMemo(
    () => reservations.filter((reservation) => reservation.status !== "CART"),
    [reservations]
  );

  const totalCartItems = useMemo(
    () => reservations.filter((reservation) => reservation.status === "CART").length,
    [reservations]
  );

  const resolvedCartPageSize = useMemo(() => resolvePageSize(cartPageSize), [cartPageSize]);
  const resolvedActivePageSize = useMemo(() => resolvePageSize(activePageSize), [activePageSize]);

  const paginatedActiveReservations = useMemo(
    () => paginateSlice(activeReservations, activePage, resolvedActivePageSize),
    [activeReservations, activePage, resolvedActivePageSize]
  );

  const readyToPayCartCount = useMemo(
    () => reservations.filter((reservation) => isCartReservationReadyToPay(reservation)).length,
    [reservations]
  );

  const cartWorkflowStep = useMemo(() => getCartWorkflowStep(reservations), [reservations]);

  const payByHouseTarget = useMemo(() => {
    if (cartVendorGroups.length === 0) return null;

    for (const [vendorId, group] of cartVendorGroups) {
      const selectedItems = group.items.filter((reservation) => selectedCartIds.has(reservation.id));
      if (selectedItems.length > 0) {
        return { vendorId, group, selectedItems, totals: housePayTotals(selectedItems) };
      }
    }

    const [vendorId, group] = cartVendorGroups[0];
    return { vendorId, group, selectedItems: [] as ReservationWithItems[], totals: housePayTotals([]) };
  }, [cartVendorGroups, selectedCartIds]);

  useEffect(() => {
    const selectableIds = reservations
      .filter((reservation) => reservation.status === "CART" && isCartReservationSelectable(reservation))
      .map((reservation) => reservation.id);
    setSelectedCartIds(new Set(selectableIds));
  }, [reservations]);

  useEffect(() => {
    setActivePage((current) => Math.min(current, Math.max(paginatedActiveReservations.totalPages - 1, 0)));
  }, [paginatedActiveReservations.totalPages]);

  function handleCartPageSizeChange(value: string) {
    setCartPageSize(value);
    setCartVendorPages({});
  }

  function setVendorCartPage(vendorId: number, page: number) {
    setCartVendorPages((current) => ({ ...current, [vendorId]: page }));
  }

  async function handleRemoveCartItem(reservationId: number) {
    setRemovingCartId(reservationId);
    try {
      await removeReservation(reservationId);
      setReservations((current) => current.filter((reservation) => reservation.id !== reservationId));
      setSelectedCartIds((current) => {
        const next = new Set(current);
        next.delete(reservationId);
        return next;
      });
      triggerRefresh();
      toast.success("Removed from saved cart.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to remove this costume.");
    } finally {
      setRemovingCartId(null);
    }
  }

  function toggleCartSelection(reservationId: number) {
    setSelectedCartIds((current) => {
      const next = new Set(current);
      if (next.has(reservationId)) next.delete(reservationId);
      else next.add(reservationId);
      return next;
    });
  }

  function toggleVendorCartSelection(reservationsInGroup: ReservationWithItems[]) {
    const selectableIds = reservationsInGroup
      .filter((reservation) => isCartReservationSelectable(reservation))
      .map((reservation) => reservation.id);
    const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedCartIds.has(id));

    setSelectedCartIds((current) => {
      const next = new Set(current);
      if (allSelected) {
        selectableIds.forEach((id) => next.delete(id));
      } else {
        selectableIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }

  function openCartForVendorGroup(
    vendorId: number,
    group: { vendorName: string; items: ReservationWithItems[] },
    readyOnly: boolean
  ) {
    const selectedInGroup = group.items.filter((reservation) => selectedCartIds.has(reservation.id));
    const reservationIds = (readyOnly ? selectedInGroup : group.items)
      .filter((reservation) => isCartReservationSelectable(reservation))
      .map((reservation) => reservation.id);

    if (readyOnly && reservationIds.length === 0) {
      toast.error("Select at least one ready costume to pay for.");
      return;
    }

    openCart({
      vendorId,
      reservationIds: readyOnly ? reservationIds : undefined,
      step: readyOnly && reservationIds.length > 0 ? "UPLOAD" : "CART"
    });
  }

  const incompleteDraftCount = useMemo(
    () => reservations.filter((reservation) => reservation.status === "CART" && isCartReservationDraft(reservation)).length,
    [reservations]
  );

  const paymentsByReservation = useMemo(() => {
    const map = new Map<number, Payment[]>();

    for (const payment of payments) {
      for (const reservationId of payment.reservation_ids || []) {
        const existing = map.get(reservationId) || [];
        existing.push(payment);
        map.set(reservationId, existing);
      }
    }

    return map;
  }, [payments]);

  const pendingPaymentReservations = useMemo(
    () =>
      reservations.filter((reservation) => {
        if (reservation.status !== "PENDING_PAYMENT") return false;
        return !hasActivePaymentForReservation(paymentsByReservation.get(reservation.id) || []);
      }),
    [paymentsByReservation, reservations]
  );

  useEffect(() => {
    if (!hasLoadedOnce) return;
    const nextHint = resolveReservationsSkeletonVariant(reservations);
    writeLayoutHint(nextHint);
    setLayoutHint(nextHint);
  }, [hasLoadedOnce, reservations]);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      setReservations([]);
      setPayments([]);
      setSavedLocations([]);
      setIsLoading(false);
      setHasLoadedOnce(false);
      return;
    }
    if (user.role === "ADMIN") {
      router.replace("/admin");
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    Promise.all([myReservations(), myPayments(), listSavedLocations()])
      .then(async ([loadedReservations, loadedPayments, nextLocations]) => {
        if (cancelled) return;
        let nextReservations = loadedReservations;
        let nextPayments = loadedPayments;
        const pendingPayMongo = nextPayments.filter(
          (payment) => payment.provider === "PAYMONGO" && payment.status === "PENDING" && payment.request_reference
        );
        if (pendingPayMongo.length > 0) {
          await Promise.all(
            pendingPayMongo.map((payment) => syncPayMongoCheckout(payment.request_reference as string).catch(() => null))
          );
          if (!cancelled) {
            const [freshReservations, freshPayments] = await Promise.all([myReservations(), myPayments()]);
            nextReservations = freshReservations;
            nextPayments = freshPayments;
          }
        }
        if (cancelled) return;
        setReservations(nextReservations);
        setPayments(nextPayments);
        setSavedLocations(nextLocations);
        setHasLoadedOnce(true);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof ApiError ? error.message : "Failed to load reservations");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, isAuthLoading, reloadKey, router, refreshKey]);

  async function reloadReservations() {
    const [nextReservations, nextPayments] = await Promise.all([myReservations(), myPayments()]);
    setReservations(nextReservations);
    setPayments(nextPayments);
  }

  async function handleUploadAdjustmentPayment(reservation: ReservationWithItems, adjustment: ReservationAdjustment) {
    const file = adjustmentFiles[adjustment.id];
    if (!file) {
      toast.error("Choose a receipt file for this surcharge request.");
      return;
    }

    setUploadingAdjustmentId(adjustment.id);
    try {
      await uploadReservationAdjustmentPayment(adjustment.id, file);
      const [nextReservations, nextPayments] = await Promise.all([myReservations(), myPayments()]);
      setReservations(nextReservations);
      setPayments(nextPayments);
      setAdjustmentFiles((current) => ({ ...current, [adjustment.id]: null }));
      toast.success(`Supplemental payment submitted for reservation #${reservation.id}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to upload the supplemental payment.");
    } finally {
      setUploadingAdjustmentId(null);
    }
  }

  async function handleContinuePayMongo(payment: Payment) {
    try {
      const session =
        payment.payment_purpose === "RESERVATION_ADJUSTMENT" && payment.reservation_adjustment_id
          ? await createPayMongoCheckout({ reservationAdjustmentId: payment.reservation_adjustment_id })
          : await createPayMongoCheckout({ reservationIds: (payment.reservation_ids || []).map(Number) });
      window.location.assign(session.checkoutUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "PayMongo checkout could not be started.");
    }
  }

  async function handlePayPayMongoAdjustment(adjustmentId: number) {
    try {
      const session = await createPayMongoCheckout({ reservationAdjustmentId: adjustmentId });
      window.location.assign(session.checkoutUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "PayMongo checkout could not be started.");
    }
  }

  async function handleConfirmReceived(reservation: ReservationWithItems) {
    const file = handoffFiles[reservation.id];
    if (!file) {
      toast.error("Upload a photo showing you received the costume.");
      return;
    }

    setHandoffActionId(reservation.id);
    try {
      await confirmReservationReceived(reservation.id, file);
      const nextReservations = await myReservations();
      setReservations(nextReservations);
      setHandoffFiles((current) => ({ ...current, [reservation.id]: null }));
      toast.success("Receipt confirmed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to confirm receipt.");
    } finally {
      setHandoffActionId(null);
    }
  }

  async function handleInitiateReturn(reservation: ReservationWithItems) {
    const file = handoffFiles[reservation.id];
    if (!file) {
      toast.error("Upload a photo of the costume you are returning.");
      return;
    }

    setHandoffActionId(reservation.id);
    try {
      await initiateReservationReturn(reservation.id, file);
      const nextReservations = await myReservations();
      setReservations(nextReservations);
      setHandoffFiles((current) => ({ ...current, [reservation.id]: null }));
      toast.success("Return initiated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to initiate return.");
    } finally {
      setHandoffActionId(null);
    }
  }

  async function handleCancelReservation(reservation: ReservationWithItems) {
    setHandoffActionId(reservation.id);
    try {
      await cancelReservation(reservation.id);
      const nextReservations = await myReservations();
      setReservations(nextReservations);
      toast.success("Reservation cancelled.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to cancel reservation.");
    } finally {
      setHandoffActionId(null);
    }
  }

  if (isAuthLoading || (user && user.role !== "ADMIN" && isLoading && !hasLoadedOnce)) {
    return <ReservationsPageSkeleton variant={layoutHint} />;
  }

  if (!user) {
    return (
      <div className="min-h-screen reservations-shell">
        <div className="mx-auto w-full max-w-[1200px] px-6 pb-24 pt-20 text-center">
          <div className="mx-auto flex max-w-sm flex-col items-center gap-6 animate-fade-up">
            <div className="rounded-full border border-border bg-card p-5 text-muted-foreground/30">
              <CalendarDays className="mx-auto size-10" />
            </div>
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-primary">Backstage pass required</p>
              <h1 className="font-display text-3xl font-semibold text-foreground">Your Reservations</h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Sign in to view and manage your costume reservations.
              </p>
            </div>
            <Link
              href="/login?next=/reservations"
              className={cn(buttonVariants({ size: "lg" }), "h-10 px-6 hover-snap", actionLabelClass)}
            >
              Log in to continue
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (user.role === "ADMIN") {
    return (
      <div className="min-h-screen reservations-shell">
        <div className="mx-auto w-full max-w-[1200px] px-6 pb-24 pt-20 text-center">
          <div className="mx-auto flex max-w-sm flex-col items-center gap-6 animate-fade-up">
            <div className="rounded-full border border-border bg-card p-5 text-muted-foreground/30">
              <CalendarDays className="mx-auto size-10" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-3xl font-semibold text-foreground">Unavailable</h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Administrators cannot make or view personal reservations.
              </p>
            </div>
            <Link href="/" className={cn(buttonVariants({ size: "lg" }), "h-10 px-6 hover-snap", actionLabelClass)}>
              Return home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const housePay = payByHouseTarget
    ? cartHousePayState(payByHouseTarget.group.items, payByHouseTarget.selectedItems)
    : null;
  const payableCount = housePay?.payableCount ?? 0;
  const excludedLooks = housePay ? housePay.lookCount - housePay.payableCount : 0;
  const lookLabel = payableCount === 1 ? "look" : "looks";

  return (
    <div className="min-h-screen reservations-shell">
      <div className="mx-auto w-full max-w-[1200px] px-6 pb-24 pt-10">
        <ReservationsHero
          compact={cartVendorGroups.length > 0}
          savedCount={totalCartItems}
          activeCount={activeReservations.length}
          pendingPaymentCount={pendingPaymentReservations.length}
          readyToPayCount={readyToPayCartCount}
        />

        {cartVendorGroups.length > 0 ? (
          <section className="mb-12 space-y-6 animate-fade-up">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-primary">Saved cart</p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
                  Pay by house
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  Configure dates and delivery per vendor, then pay once per house.
                </p>
              </div>

              <div className="workflow-bar w-full lg:max-w-md">
                <CartWorkflowActs currentStep={cartWorkflowStep} />
              </div>
            </div>

            <CollectionToolbar
              noun="saved costume"
              total={totalCartItems}
              pageSize={cartPageSize}
              view={cartView}
              showViewToggle
              showPageSize={totalCartItems > resolvedCartPageSize}
              onPageSizeChange={handleCartPageSizeChange}
              onViewChange={setCartView}
            />

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
              <div className="flex flex-col gap-5 lg:col-span-8">
                {cartVendorGroups.map(([vendorId, group]) => {
                  const vendorPage = cartVendorPages[vendorId] ?? 0;
                  const paginatedGroup = paginateSlice(group.items, vendorPage, resolvedCartPageSize);
                  const groupReadyToPay = group.items.every((reservation) => isCartReservationReadyToPay(reservation));
                  const groupHasDrafts = group.items.some((reservation) => isCartReservationDraft(reservation));
                  const draftCount = group.items.filter((reservation) => isCartReservationDraft(reservation)).length;
                  const selectableIds = group.items
                    .filter((reservation) => isCartReservationSelectable(reservation))
                    .map((reservation) => reservation.id);
                  const selectedInGroup = group.items.filter((reservation) => selectedCartIds.has(reservation.id));
                  const allSelectableSelected =
                    selectableIds.length > 0 && selectableIds.every((id) => selectedCartIds.has(id));
                  const someSelectableSelected = selectableIds.some((id) => selectedCartIds.has(id));
                  const selectAllState: boolean | "indeterminate" = allSelectableSelected
                    ? true
                    : someSelectableSelected
                      ? "indeterminate"
                      : false;
                  const houseVerified = cartVendorIsVerified(group.items);

                  return (
                    <div key={vendorId} className="panel-card shadow-coral-hover overflow-hidden p-5 sm:p-6">
                      <div className="mb-5 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-display text-xl font-semibold text-foreground">{group.vendorName}</p>
                            {houseVerified ? (
                              <span className="inline-flex items-center rounded-full border border-accent/30 bg-brand-gold-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-brand-ink">
                                Verified
                              </span>
                            ) : null}
                            {groupReadyToPay ? (
                              <span className="text-sm text-muted-foreground">{looksReadyCopy(group.items.length)}</span>
                            ) : groupHasDrafts ? (
                              <span className="rounded-full border border-amber-400/40 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                {lookNeedsDatesCopy(draftCount)}
                              </span>
                            ) : null}
                          </div>
                          {selectedInGroup.length > 0 && selectedInGroup.length < group.items.length ? (
                            <p className="text-sm text-muted-foreground">
                              {selectedInGroup.length} selected for checkout
                            </p>
                          ) : null}
                          {selectableIds.length > 0 ? (
                            <div className="mt-3 flex items-center gap-2">
                              <Checkbox
                                id={`select-all-${vendorId}`}
                                checked={selectAllState}
                                onCheckedChange={() => toggleVendorCartSelection(group.items)}
                              />
                              <Label
                                htmlFor={`select-all-${vendorId}`}
                                className="cursor-pointer text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
                              >
                                Select all ready for checkout
                              </Label>
                            </div>
                          ) : null}
                        </div>

                        {groupHasDrafts ? (
                          <Button
                            type="button"
                            size="lg"
                            className={cn("h-10 shrink-0 px-5", actionLabelClass)}
                            onClick={() => setVendorSetup({ vendorName: group.vendorName, reservations: group.items })}
                          >
                            <CalendarDays data-icon="inline-start" />
                            Complete booking details
                          </Button>
                        ) : null}
                      </div>

                      <div
                        className={cn(
                          "mt-6",
                          cartView === "grid"
                            ? "grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-3"
                            : "divide-y divide-border border-y border-border"
                        )}
                      >
                        {paginatedGroup.items.map((reservation) => {
                          const image = primaryImage(reservation);
                          const firstItem = reservation.items?.[0];
                          const title = firstItem?.Costume?.name || `Costume #${reservation.id}`;
                          const draftStatus = getCartDraftStatusMeta(reservation);
                          const selectable = isCartReservationSelectable(reservation);
                          const isSelected = selectedCartIds.has(reservation.id);
                          const days =
                            reservation.start_date && reservation.end_date
                              ? countRentalDaysInclusive(reservation.start_date, reservation.end_date)
                              : 0;
                          const dateRange =
                            reservation.start_date && reservation.end_date
                              ? `${formatReservationDate(reservation.start_date)} to ${formatReservationDate(reservation.end_date)}`
                              : "Rental dates not chosen";
                          const deliveryLine = cartItemDeliveryLine(reservation);
                          const dateLabel = deliveryLine ? `${dateRange} · ${deliveryLine}` : dateRange;
                          const missingSummary =
                            draftStatus.missing.length > 0
                              ? `Still needed: ${draftStatus.missing
                                  .map((step) => (step === "dates" ? "rental dates" : "delivery details"))
                                  .join(" and ")}`
                              : null;

                          return (
                            <SavedCartItem
                              key={reservation.id}
                              reservation={reservation}
                              view={cartView}
                              title={title}
                              image={image}
                              days={days}
                              dateLabel={dateLabel}
                              missingSummary={missingSummary}
                              statusLabel={draftStatus.label}
                              statusClassName={draftStatus.className}
                              selectable={selectable}
                              isSelected={isSelected}
                              isRemoving={removingCartId === reservation.id}
                              onToggle={() => toggleCartSelection(reservation.id)}
                              onRemove={() => void handleRemoveCartItem(reservation.id)}
                              costumeHref={firstItem?.costume_id ? `/costumes/${firstItem.costume_id}` : null}
                            />
                          );
                        })}
                      </div>

                      {paginatedGroup.totalPages > 1 ? (
                        <CollectionToolbar
                          className="mt-4 border-dashed bg-muted/20"
                          noun="costume in this vendor"
                          total={group.items.length}
                          start={paginatedGroup.start}
                          end={paginatedGroup.end}
                          page={paginatedGroup.page}
                          totalPages={paginatedGroup.totalPages}
                          pageSize={cartPageSize}
                          showPageSize={false}
                          onPageSizeChange={handleCartPageSizeChange}
                          onPageChange={(page) => setVendorCartPage(vendorId, page)}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {payByHouseTarget ? (
                <aside className="lg:col-span-4">
                  <div className="sticky top-24 space-y-5 rounded-xl border border-border bg-card p-6">
                    <p className="font-display text-xl font-semibold text-foreground">
                      {payByHouseTarget.group.vendorName}
                    </p>
                    {housePay ? (
                      <dl className="space-y-2 text-sm">
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-muted-foreground">
                            Subtotal ({payableCount} {lookLabel})
                          </dt>
                          <dd className="tabular-nums text-foreground">
                            {housePay.priced ? formatPeso(housePay.totals.costumeSubtotal) : "—"}
                          </dd>
                        </div>
                        {housePay.priced && housePay.totals.hasDeliveryPayload ? (
                          <div className="flex items-baseline justify-between gap-4">
                            <dt className="text-muted-foreground">Delivery</dt>
                            <dd className="tabular-nums text-foreground">
                              {formatPeso(housePay.totals.delivery)}
                            </dd>
                          </div>
                        ) : null}
                        <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3">
                          <dt className="font-medium text-foreground">Total</dt>
                          <dd className="font-display text-3xl text-primary tabular-nums">
                            {housePay.priced ? formatPeso(housePay.totals.total) : "—"}
                          </dd>
                        </div>
                        {excludedLooks > 0 ? (
                          <p className="pt-1 text-sm leading-relaxed text-muted-foreground">
                            {excludedLooks === 1
                              ? "1 other look in this house is not in this total."
                              : `${excludedLooks} other looks in this house are not in this total.`}
                          </p>
                        ) : null}
                        {housePay.priced ? null : (
                          <p className="pt-1 text-sm leading-relaxed text-muted-foreground">
                            Add dates and delivery to see the price.
                          </p>
                        )}
                      </dl>
                    ) : null}
                    <div className="flex flex-col gap-2">
                      <Button
                        type="button"
                        size="lg"
                        className="h-11 w-full rounded-xl text-sm font-semibold hover-snap"
                        disabled={payByHouseTarget.selectedItems.length === 0}
                        onClick={() =>
                          openCartForVendorGroup(payByHouseTarget.vendorId, payByHouseTarget.group, true)
                        }
                      >
                        Pay {payByHouseTarget.group.vendorName}
                      </Button>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Opens delivery for the looks in this total. Money moves after that step.
                      </p>
                      <Link
                        href="/"
                        className={cn(
                          buttonVariants({ variant: "ghost", size: "lg" }),
                          "h-10 w-full rounded-xl text-sm font-medium"
                        )}
                      >
                        Keep shopping
                      </Link>
                    </div>
                  </div>
                </aside>
              ) : null}
            </div>
          </section>
        ) : null}

        {(activeReservations.length > 0 || cartVendorGroups.length === 0) ? (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div
            className={cn(
              "flex flex-col gap-12",
              cartVendorGroups.length > 0 ? "lg:col-span-12" : "lg:col-span-7 xl:col-span-8"
            )}
          >
          {activeReservations.length > 0 ? (
            <section className="space-y-6 animate-fade-up-delay-1">
              <div className="space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-primary">
                  {cartVendorGroups.length > 0 ? "Confirmed bookings" : "Your bookings"}
                </p>
                <h2 className="section-heading">Active reservations</h2>
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  Track payment, vendor review, delivery, and returns — each booking reads like a call sheet.
                </p>
              </div>

              <CollectionToolbar
                noun="reservation"
                total={activeReservations.length}
                start={paginatedActiveReservations.start}
                end={paginatedActiveReservations.end}
                page={paginatedActiveReservations.page}
                totalPages={paginatedActiveReservations.totalPages}
                pageSize={activePageSize}
                onPageSizeChange={(value) => {
                  setActivePageSize(value);
                  setActivePage(0);
                }}
                onPageChange={setActivePage}
              />

              <div className="flex flex-col gap-5">
                {paginatedActiveReservations.items.map((reservation) => {
                  const pendingAdjustment = reservation.adjustments?.find((a) => a.status === "PENDING");
                  return (
                    <ActiveReservationCard
                      key={reservation.id}
                      reservation={reservation}
                      reservationPayments={paymentsByReservation.get(reservation.id) || []}
                      handoffActionId={handoffActionId}
                      uploadingAdjustmentId={uploadingAdjustmentId}
                      onOpenCart={() => openCart()}
                      onCancel={() => void handleCancelReservation(reservation)}
                      onConfirmReceived={() => void handleConfirmReceived(reservation)}
                      onInitiateReturn={() => void handleInitiateReturn(reservation)}
                      onUploadAdjustment={(adjustment) => void handleUploadAdjustmentPayment(reservation, adjustment)}
                      onContinuePayMongo={(payment) => void handleContinuePayMongo(payment)}
                      onPayPayMongoAdjustment={(adjustmentId) => void handlePayPayMongoAdjustment(adjustmentId)}
                      onHandoffFileChange={(file) =>
                        setHandoffFiles((current) => ({ ...current, [reservation.id]: file }))
                      }
                      onAdjustmentFileChange={(file) => {
                        if (!pendingAdjustment) return;
                        setAdjustmentFiles((current) => ({ ...current, [pendingAdjustment.id]: file }));
                      }}
                    />
                  );
                })}
              </div>
            </section>
          ) : cartVendorGroups.length === 0 && loadError ? (
            <LoadFailure
              title="Reservations did not load"
              message={loadError}
              onRetry={() => setReloadKey((key) => key + 1)}
            />
          ) : cartVendorGroups.length === 0 ? (
            <div className="panel-card flex flex-col items-center gap-6 px-8 py-20 text-center sm:px-12 animate-fade-up">
              <div className="rounded-full border border-border bg-muted/40 p-5 text-muted-foreground/25">
                <CalendarDays className="size-10" />
              </div>
              <div className="max-w-sm space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-primary">Empty stage</p>
                <p className="font-display text-2xl font-semibold text-foreground">No reservations yet</p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Save costumes from the marketplace, then finish your booking here.
                </p>
              </div>
              <Link
                href="/"
                className={cn(buttonVariants({ size: "lg" }), "h-10 px-6 hover-snap", actionLabelClass)}
              >
                Browse costumes
              </Link>
            </div>
          ) : null}
        </div>

        {cartVendorGroups.length === 0 ? (
          <div className="lg:col-span-5 xl:col-span-4 animate-fade-up-delay-2">
            <ReservationsSidebar
              pendingPaymentCount={pendingPaymentReservations.length}
              readyToPayCount={readyToPayCartCount}
              incompleteDraftCount={incompleteDraftCount}
              onOpenCart={() => openCart()}
            />
          </div>
        ) : null}
      </div>
        ) : null}

      {vendorSetup ? (
        <VendorCartSetupModal
          vendorName={vendorSetup.vendorName}
          reservations={vendorSetup.reservations}
          savedLocations={savedLocations}
          open={Boolean(vendorSetup)}
          onOpenChange={(open) => {
            if (!open) setVendorSetup(null);
          }}
          onSaved={() => void reloadReservations()}
        />
      ) : null}
      </div>
    </div>
  );
}
