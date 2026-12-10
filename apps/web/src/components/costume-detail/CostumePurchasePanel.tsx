"use client";

import { useState, type ReactNode } from "react";
import { format } from "date-fns";
import { CalendarIcon, ExclamationTriangleIcon as AlertCircle } from "@radix-ui/react-icons";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function startOfLocalDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function DateField({
  label,
  value,
  onSelect,
  disabledDate,
  placeholder
}: {
  label: string;
  value?: Date;
  onSelect: (date: Date | undefined) => void;
  disabledDate?: (date: Date) => boolean;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-foreground">{label}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={cn("h-11 w-full justify-start rounded-md px-3 font-normal", !value && "text-muted-foreground")}
          >
            <CalendarIcon className="mr-2 size-4" />
            {value ? format(value, "MMM d, yyyy") : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={value}
            onSelect={(next) => {
              onSelect(next);
              if (next) setOpen(false);
            }}
            disabled={disabledDate}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

interface CostumePurchasePanelProps {
  name: string;
  metaLine: string;
  priceAmount: number;
  priceLabel: string;
  pricingNote: string;
  quoteAmount?: number | null;
  rentalDayCount?: number;
  startDate?: Date;
  endDate?: Date;
  onStartDateChange: (date: Date | undefined) => void;
  onEndDateChange: (date: Date | undefined) => void;
  vendorDisplayName: string;
  hasVendor: boolean;
  vendorVerified?: boolean;
  fulfillmentLine?: string;
  breadcrumb?: ReactNode;
  isOwnCostume: boolean;
  isAddingToCart: boolean;
  onReserve: () => void;
  onAddToCart: () => void;
  onMessageVendor?: () => void;
  formatMoney: (value: number) => string;
  showActions?: boolean;
  /** Desktop purchase card: fixed ticket, not a stretched column. */
  ticket?: boolean;
  className?: string;
}

export function CostumePurchasePanel({
  name,
  metaLine,
  priceAmount,
  priceLabel,
  pricingNote,
  quoteAmount,
  rentalDayCount = 0,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  vendorDisplayName,
  hasVendor,
  vendorVerified = false,
  fulfillmentLine,
  breadcrumb,
  isOwnCostume,
  isAddingToCart,
  onReserve,
  onAddToCart,
  onMessageVendor,
  formatMoney,
  showActions = true,
  ticket = false,
  className
}: CostumePurchasePanelProps) {
  const today = startOfLocalDay(new Date());
  const displayedAmount = quoteAmount && rentalDayCount > 0 ? quoteAmount : priceAmount;
  const displayedLabel =
    quoteAmount && rentalDayCount > 0
      ? `${rentalDayCount} day${rentalDayCount === 1 ? "" : "s"}`
      : priceLabel;

  return (
    <aside
      className={cn(
        ticket && "lg:h-full lg:w-[25rem] lg:max-w-full lg:justify-self-end",
        className
      )}
    >
      <div className={cn(ticket ? "login-ticket-panel costume-buy-ticket h-full" : "space-y-5")}>
        <div className="space-y-2">
          {breadcrumb}

          <h1
            className={cn(
              "font-display font-semibold leading-[1.15] tracking-tight text-foreground",
              ticket ? "text-[2.15rem] leading-[1.05] sm:text-[2.65rem]" : "text-[1.75rem] md:text-[2rem]"
            )}
          >
            {name}
          </h1>

          {metaLine ? (
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{metaLine}</p>
          ) : null}
        </div>

        <div>
          <p className={cn("font-display font-semibold text-primary", ticket ? "text-4xl" : "text-3xl")}>
            {formatMoney(displayedAmount)}
            <span className="ml-1 text-base font-normal text-muted-foreground"> / {displayedLabel}</span>
          </p>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">{pricingNote}</p>
        </div>

        {!isOwnCostume ? (
          <div className={cn("space-y-2", ticket && "costume-ticket-notch-anchor")}>
            {ticket ? (
              <>
                <div className="costume-ticket-notch costume-ticket-notch--left" aria-hidden="true" />
                <div className="costume-ticket-notch costume-ticket-notch--right" aria-hidden="true" />
              </>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <DateField
                label="Start"
                value={startDate}
                placeholder="Start date"
                onSelect={(next) => {
                  onStartDateChange(next);
                  if (next && endDate && endDate < next) onEndDateChange(undefined);
                }}
                disabledDate={(date) => date < today}
              />
              <DateField
                label="End"
                value={endDate}
                placeholder="End date"
                onSelect={onEndDateChange}
                disabledDate={(date) => date < (startDate ?? today)}
              />
            </div>
            {fulfillmentLine ? <p className="text-sm text-muted-foreground">{fulfillmentLine}</p> : null}
          </div>
        ) : null}

        {isOwnCostume ? (
          <Alert className="rounded-md border-border bg-muted/30">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Your listing</AlertTitle>
            <AlertDescription>You cannot add your own costume to your cart.</AlertDescription>
          </Alert>
        ) : showActions ? (
          <div className="grid gap-2.5 pt-1">
            <Button
              className="h-12 text-base font-semibold hover-snap"
              data-testid="reserve-cta"
              onClick={onReserve}
            >
              Reserve this look
            </Button>
            <Button
              variant="outline"
              className="h-12 text-base font-semibold"
              onClick={onAddToCart}
              disabled={isAddingToCart}
            >
              {isAddingToCart ? "Adding..." : "Add to cart"}
            </Button>
            {onMessageVendor ? (
              <Button
                variant="outline"
                className="h-12 text-base font-semibold"
                data-testid="message-vendor"
                onClick={onMessageVendor}
              >
                Message vendor
              </Button>
            ) : null}
          </div>
        ) : null}

        {hasVendor ? (
          <div className={cn("flex flex-wrap items-center gap-2", ticket && "mt-auto pt-4")}>
            <span className="text-sm font-medium text-foreground">{vendorDisplayName}</span>
            {vendorVerified ? (
              <span className="inline-flex items-center rounded-full border border-accent/30 bg-brand-gold-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-brand-ink">
                Verified house
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </aside>
  );
}

interface CostumeCallSheetProps {
  details: Array<{
    label: string;
    value: string;
  }>;
}

export function CostumeCallSheet({ details }: CostumeCallSheetProps) {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {details.map((detail) => (
        <div key={detail.label} className="border-t border-border pt-3">
          <dt className="text-xs text-muted-foreground">{detail.label}</dt>
          <dd className="mt-1 font-medium text-foreground">{detail.value}</dd>
        </div>
      ))}
    </dl>
  );
}
