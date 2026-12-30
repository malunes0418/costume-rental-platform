import * as React from "react"

import { cn } from "@/lib/utils"

const fieldClass =
  "w-full min-w-0 rounded-2xl border-0 bg-tile text-[17px] text-ink outline-offset-0 placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:bg-[#fbe4e1]"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldClass,
        "min-h-14 px-[18px] file:mr-3 file:border-0 file:bg-transparent file:font-bold",
        className
      )}
      {...props}
    />
  )
}

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldClass, "min-h-28 resize-y px-[18px] py-3.5 leading-snug", className)}
      {...props}
    />
  )
}

export { Input, Textarea, fieldClass }
