import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-center text-sm font-semibold transition-[color,background-color,filter,transform,box-shadow] duration-150 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-key hover:brightness-90 active:translate-y-0.5 active:shadow-none",
        destructive:
          "bg-destructive text-destructive-foreground hover:brightness-90",
        outline:
          "border-2 border-primary-text bg-card text-primary-text hover:bg-secondary",
        secondary:
          "border border-input bg-secondary text-secondary-foreground hover:brightness-95",
        ghost: "text-foreground hover:bg-secondary",
        link: "text-primary-text underline underline-offset-4 hover:no-underline",
      },
      size: {
        default: "min-h-11 px-5 py-2 has-[>svg]:px-4",
        sm: "min-h-11 gap-1.5 px-4 py-2 text-sm has-[>svg]:px-3",
        lg: "min-h-13 px-7 py-2.5 text-base has-[>svg]:px-5",
        icon: "size-11",
        "icon-sm": "size-11",
        "icon-lg": "size-12",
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
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
