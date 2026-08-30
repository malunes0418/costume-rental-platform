import { cn } from "@/lib/utils";

interface CostumeActSectionProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  headingId?: string;
}

export function CostumeActSection({
  title,
  subtitle,
  children,
  className,
  headingId
}: CostumeActSectionProps) {
  return (
    <section className={cn("space-y-4", className)} aria-labelledby={headingId}>
      <div>
        <h2 id={headingId} className="font-display text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        {subtitle ? <p className="mt-1 max-w-prose text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {children}
    </section>
  );
}
