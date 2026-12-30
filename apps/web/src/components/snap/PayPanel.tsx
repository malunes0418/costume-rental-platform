import type { ReactNode } from "react";

import { formatPeso } from "@/lib/money";
import { cn } from "@/lib/utils";

export type MoneyRow = {
  label: ReactNode;
  /** Null shows `instead`. */
  amount: number | null;
  instead?: string;
};

type MoneyRowsProps = {
  rows: MoneyRow[];
  total?: number;
  totalLabel?: ReactNode;
  className?: string;
};

export function MoneyRows({ rows, total, totalLabel = "Total", className }: MoneyRowsProps) {
  return (
    <dl className={cn("m-0 grid grid-cols-1 gap-1", className)}>
      {rows.map((row, index) => (
        <div key={index} className="flex justify-between gap-4">
          <dt>{row.label}</dt>
          <dd className="m-0 text-right">{row.amount === null ? row.instead ?? "" : row.amount === 0 ? "Free" : formatPeso(row.amount)}</dd>
        </div>
      ))}
      {total === undefined ? null : (
        <div className="flex justify-between gap-4 pt-1 text-lg font-bold">
          <dt>{totalLabel}</dt>
          <dd className="m-0">{formatPeso(total)}</dd>
        </div>
      )}
    </dl>
  );
}

/** The near-black box where money is agreed. */
export function PayPanel({
  title,
  className,
  children,
  ...rest
}: { title?: ReactNode; className?: string; children: ReactNode } & Omit<React.ComponentProps<"section">, "title">) {
  return (
    <section className={cn("grid grid-cols-1 gap-4 rounded-3xl bg-ink px-5 py-6 text-white sm:px-6", className)} {...rest}>
      {title ? <h2 className="m-0 text-[27px]">{title}</h2> : null}
      {children}
    </section>
  );
}
