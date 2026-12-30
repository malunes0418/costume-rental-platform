import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

type FieldProps = {
  label: ReactNode
  htmlFor?: string
  hint?: ReactNode
  error?: ReactNode
  className?: string
  children: ReactNode
}

/** A label, its control, and one line of help or error underneath. */
export function Field({ label, htmlFor, hint, error, className, children }: FieldProps) {
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={htmlFor} className="mb-[7px] block font-bold">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="m-0 mt-1.5 text-[15px] font-bold text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="m-0 mt-1.5 text-[15px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}
