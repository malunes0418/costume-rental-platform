"use client";

import Image from "next/image";
import { toast } from "sonner";

import { resolveApiAsset } from "@/lib/assets";
import type { VendorPaymentMethod } from "@/lib/vendor";

function CopyLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <span className="block text-sm text-muted-foreground">{label}</span>
        <strong className="block break-words">{value}</strong>
      </div>
      <button
        type="button"
        aria-label={`Copy ${label.toLowerCase()}`}
        className="text-link shrink-0 border-0 bg-transparent p-0"
        onClick={() =>
          navigator.clipboard
            .writeText(value)
            .then(() => toast("Copied."))
            .catch(() => toast.error("Your browser didn't let us copy that."))
        }
      >
        Copy
      </button>
    </div>
  );
}

/** One of the shop's own accounts. */
export function PaymentMethodCard({ method }: { method: VendorPaymentMethod }) {
  return (
    <div className="rounded-2xl bg-tile px-5 py-4">
      <h3 className="m-0 text-xl">
        {method.label}
        {method.bank_name && method.bank_name !== method.label ? `, ${method.bank_name}` : ""}
      </h3>
      <CopyLine label="Name" value={method.account_name} />
      <CopyLine label="Number" value={method.account_number} />
      {method.instructions ? <p className="m-0 mt-1 whitespace-pre-line">{method.instructions}</p> : null}
      {method.qr_image_url ? (
        <span className="relative mt-3 block size-48 rounded-xl bg-white">
          <Image
            src={resolveApiAsset(method.qr_image_url)}
            alt={`${method.label} QR code`}
            fill
            unoptimized
            className="object-contain p-2"
          />
        </span>
      ) : null}
    </div>
  );
}
