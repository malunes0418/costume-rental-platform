import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/** Every button is a pill. Coral moves things forward, ink sits on coral, paper sits on ink. */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full border-0 text-center font-bold no-underline transition-[background-color,opacity,transform] duration-150 select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-coral text-ink hover:bg-coral-hover",
        ink: "bg-ink text-white hover:bg-[#38333d]",
        paper: "bg-white text-ink hover:bg-cream",
        gold: "bg-gold text-ink hover:bg-[#ffd47e]",
        outline: "bg-tile text-ink hover:bg-tile-hover",
        secondary: "bg-tile text-ink hover:bg-tile-hover",
        ghost: "bg-transparent text-current hover:bg-tile",
        destructive: "bg-[#fbe4e1] text-danger hover:bg-[#f7d3ce]",
        link: "bg-transparent px-0! underline underline-offset-[3px] hover:decoration-2",
      },
      size: {
        default: "min-h-[50px] px-6 py-2 text-base",
        xs: "min-h-9 px-3.5 py-1 text-sm",
        sm: "min-h-11 px-[18px] py-1.5 text-[15px]",
        lg: "min-h-[60px] px-8 py-2.5 text-lg",
        icon: "size-11",
        "icon-xs": "size-9",
        "icon-sm": "size-10",
        "icon-lg": "size-[52px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
