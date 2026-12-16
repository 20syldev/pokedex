import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "inline-flex max-w-full shrink-0 items-center justify-center gap-2 rounded-full text-center text-sm font-semibold [overflow-wrap:anywhere] transition-[color,background-color,border-color,opacity,translate,scale] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "key bg-primary text-primary-foreground shadow-key hover:bg-primary-hover active:bg-primary-press aria-disabled:hover:bg-primary aria-disabled:active:bg-primary",
        destructive:
          "key bg-destructive text-destructive-foreground shadow-key hover:bg-destructive-hover active:bg-destructive-press",
        outline:
          "press border-2 border-primary-text bg-card text-primary-text hover:bg-secondary active:border-primary active:bg-primary active:text-primary-foreground aria-disabled:hover:bg-card aria-disabled:active:border-primary-text aria-disabled:active:bg-card aria-disabled:active:text-primary-text",
        secondary:
          "press border border-input bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-press aria-disabled:hover:bg-secondary aria-disabled:active:bg-secondary",
        ghost: "press text-foreground hover:bg-secondary active:bg-secondary active:inset-ring-2 active:inset-ring-input",
        link: "text-primary-text underline underline-offset-4 hover:no-underline active:opacity-70",
      },
      size: {
        default: "min-h-11 px-5 py-2 has-[>svg]:px-4",
        sm: "min-h-11 gap-1.5 px-4 py-2 text-sm has-[>svg]:px-3",
        lg: "min-h-13 px-7 py-2.5 text-base has-[>svg]:px-5 max-[14rem]:text-sm max-[18rem]:px-3 max-[18rem]:has-[>svg]:px-3 max-[18rem]:[&>svg]:hidden",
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
