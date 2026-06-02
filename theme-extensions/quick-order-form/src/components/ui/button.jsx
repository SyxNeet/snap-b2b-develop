import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "sb2b__tw-inline-flex sb2b__tw-items-center sb2b__tw-justify-center sb2b__tw-gap-2 sb2b__tw-whitespace-nowrap sb2b__tw-rounded-md sb2b__tw-text-sm sb2b__tw-font-medium sb2b__tw-ring-offset-background sb2b__tw-transition-colors focus-visible:sb2b__tw-outline-none focus-visible:sb2b__tw-ring-2 focus-visible:sb2b__tw-ring-ring focus-visible:sb2b__tw-ring-offset-2 disabled:sb2b__tw-pointer-events-none disabled:sb2b__tw-opacity-50 [&_svg]:sb2b__tw-pointer-events-none [&_svg]:sb2b__tw-size-4 [&_svg]:sb2b__tw-shrink-0",
  {
    variants: {
      variant: {
        default: "sb2b__tw-bg-primary sb2b__tw-text-primary-foreground hover:sb2b__tw-bg-primary/90",
        destructive:
          "sb2b__tw-bg-destructive sb2b__tw-text-destructive-foreground hover:sb2b__tw-bg-destructive/90",
        outline:
          "sb2b__tw-border sb2b__tw-border-input sb2b__tw-bg-background hover:sb2b__tw-bg-accent hover:sb2b__tw-text-accent-foreground",
        secondary:
          "sb2b__tw-bg-secondary sb2b__tw-text-secondary-foreground hover:sb2b__tw-bg-secondary/80",
        ghost: "hover:sb2b__tw-bg-accent hover:sb2b__tw-text-accent-foreground",
        link: "sb2b__tw-text-primary sb2b__tw-underline-offset-4 hover:sb2b__tw-underline",
      },
      size: {
        default: "sb2b__tw-h-10 sb2b__tw-px-4 sb2b__tw-py-2",
        sm: "sb2b__tw-h-9 sb2b__tw-rounded-md sb2b__tw-px-3",
        lg: "sb2b__tw-h-11 sb2b__tw-rounded-md sb2b__tw-px-8",
        icon: "sb2b__tw-h-10 sb2b__tw-w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button"
  return (
    (<Comp
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props} />)
  );
})
Button.displayName = "Button"

export { Button, buttonVariants }
