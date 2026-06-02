import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

const Dialog = DialogPrimitive.Root

const DialogTrigger = DialogPrimitive.Trigger

const DialogPortal = DialogPrimitive.Portal

const DialogClose = DialogPrimitive.Close

const DialogOverlay = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "sb2b__tw-fixed sb2b__tw-inset-0 sb2b__tw-z-50 sb2b__tw-bg-black/80 sb2b__tw- data-[state=open]:sb2b__tw-animate-in data-[state=closed]:sb2b__tw-animate-out data-[state=closed]:sb2b__tw-fade-out-0 data-[state=open]:sb2b__tw-fade-in-0",
      className
    )}
    {...props} />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

const DialogContent = React.forwardRef(({ className, children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "sb2b__tw-fixed sb2b__tw-left-[50%] sb2b__tw-top-[50%] sb2b__tw-z-50 sb2b__tw-grid sb2b__tw-w-full sb2b__tw-max-w-lg sb2b__tw-translate-x-[-50%] sb2b__tw-translate-y-[-50%] sb2b__tw-gap-4 sb2b__tw-border sb2b__tw-bg-background sb2b__tw-p-6 sb2b__tw-shadow-lg sb2b__tw-duration-200 data-[state=open]:sb2b__tw-animate-in data-[state=closed]:sb2b__tw-animate-out data-[state=closed]:sb2b__tw-fade-out-0 data-[state=open]:sb2b__tw-fade-in-0 data-[state=closed]:sb2b__tw-zoom-out-95 data-[state=open]:sb2b__tw-zoom-in-95 data-[state=closed]:sb2b__tw-slide-out-to-left-1/2 data-[state=closed]:sb2b__tw-slide-out-to-top-[48%] data-[state=open]:sb2b__tw-slide-in-from-left-1/2 data-[state=open]:sb2b__tw-slide-in-from-top-[48%] sm:sb2b__tw-rounded-lg",
        className
      )}
      {...props}>
      {children}
      <DialogPrimitive.Close
        className="sb2b__tw-absolute sb2b__tw-right-4 sb2b__tw-top-4 sb2b__tw-rounded-sm sb2b__tw-opacity-70 sb2b__tw-ring-offset-background sb2b__tw-transition-opacity hover:sb2b__tw-opacity-100 focus:sb2b__tw-outline-none focus:sb2b__tw-ring-2 focus:sb2b__tw-ring-ring focus:sb2b__tw-ring-offset-2 disabled:sb2b__tw-pointer-events-none data-[state=open]:sb2b__tw-bg-accent data-[state=open]:sb2b__tw-text-muted-foreground">
        <X className="sb2b__tw-h-4 sb2b__tw-w-4" />
        <span className="sb2b__tw-sr-only">Close</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
))
DialogContent.displayName = DialogPrimitive.Content.displayName

const DialogHeader = ({
  className,
  ...props
}) => (
  <div
    className={cn(
      "sb2b__tw-flex sb2b__tw-flex-col sb2b__tw-space-y-1.5 sb2b__tw-text-center sm:sb2b__tw-text-left",
      className
    )}
    {...props} />
)
DialogHeader.displayName = "DialogHeader"

const DialogFooter = ({
  className,
  ...props
}) => (
  <div
    className={cn(
      "sb2b__tw-flex sb2b__tw-flex-col-reverse sm:sb2b__tw-flex-row sm:sb2b__tw-justify-end sm:sb2b__tw-space-x-2",
      className
    )}
    {...props} />
)
DialogFooter.displayName = "DialogFooter"

const DialogTitle = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "sb2b__tw-text-lg sb2b__tw-font-semibold sb2b__tw-leading-none sb2b__tw-tracking-tight",
      className
    )}
    {...props} />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("sb2b__tw-text-sm sb2b__tw-text-muted-foreground", className)}
    {...props} />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
