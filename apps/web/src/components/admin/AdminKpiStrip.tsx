import { cn } from "@/lib/utils";

export type AdminKpiTone = "default" | "coral" | "gold" | "amber";

export type AdminKpiItem = {
  key: string;
  label: string;
  value: string | number;
  sub?: string;
  icon?: React.ElementType;
  trend?: { dir: "up" | "down"; text: string };
  tone?: AdminKpiTone;
};

type AdminKpiStripProps = {
  items: AdminKpiItem[];
  className?: string;
};

const TONE_CARD: Record<AdminKpiTone, string> = {
  default: "border-border bg-card",
  coral: "border-primary/25 bg-brand-coral-soft",
  gold: "border-accent/30 bg-brand-gold-soft",
  amber: "border-amber-400/40 bg-amber-50/50 dark:bg-amber-950/20",
};

const TONE_VALUE: Record<AdminKpiTone, string> = {
  default: "text-foreground",
  coral: "text-primary",
  gold: "text-accent-foreground",
  amber: "text-amber-800 dark:text-amber-400",
};

const TONE_ICON: Record<AdminKpiTone, string> = {
  default: "border-border text-muted-foreground",
  coral: "border-primary/25 bg-primary/10 text-primary",
  gold: "border-accent/30 bg-accent/15 text-accent-foreground",
  amber: "border-amber-400/40 bg-amber-100/80 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
};

export function AdminKpiStrip({ items, className }: AdminKpiStripProps) {
  return (
    <div className={cn("grid grid-cols-2 gap-4 xl:grid-cols-4", className)}>
      {items.map((item) => {
        const Icon = item.icon;
        const tone = item.tone ?? "default";
        return (
          <div
            key={item.key}
            className={cn("flex flex-col gap-5 rounded-xl border p-6", TONE_CARD[tone])}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-widest leading-tight text-muted-foreground">
                {item.label}
              </p>
              {Icon ? (
                <div
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-xl border",
                    TONE_ICON[tone]
                  )}
                >
                  <Icon className="size-3.5" />
                </div>
              ) : null}
            </div>
            <p
              className={cn(
                "font-display text-4xl font-semibold leading-none tracking-tight tabular-nums",
                TONE_VALUE[tone]
              )}
            >
              {item.value}
            </p>
            {(item.sub || item.trend) && (
              <div className="mt-auto flex items-center gap-2">
                {item.trend ? (
                  <span
                    className={cn(
                      "text-[10px] font-semibold",
                      item.trend.dir === "up"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive"
                    )}
                  >
                    {item.trend.text}
                  </span>
                ) : null}
                {item.sub ? <span className="text-[10px] text-muted-foreground">{item.sub}</span> : null}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
