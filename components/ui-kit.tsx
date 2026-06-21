import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function Card({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card text-card-foreground shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  action,
  className,
}: {
  title: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 px-5 pt-4", className)}>
      <h3 className="text-sm font-semibold text-foreground text-pretty">{title}</h3>
      {action}
    </div>
  )
}

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: ReactNode
  variant?: "default" | "success" | "warning" | "destructive" | "muted"
  className?: string
}) {
  const variants: Record<string, string> = {
    default: "bg-primary/10 text-primary",
    success: "bg-success/12 text-success",
    warning: "bg-warning/15 text-warning-foreground",
    destructive: "bg-destructive/10 text-destructive",
    muted: "bg-muted text-muted-foreground",
  }
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function SectionLink({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      className="w-full rounded-lg border border-border bg-secondary/60 py-2 text-center text-xs font-medium text-primary transition-colors hover:bg-secondary"
    >
      {children}
    </button>
  )
}
