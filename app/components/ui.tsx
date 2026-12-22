import type { ComponentProps, ReactNode } from "react";

/**
 * Shared design-system primitives (UX-04). Class helpers are exported too, for
 * elements like <Link> or <a> that need to look like buttons.
 */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

const buttonBase =
  "button inline-flex items-center justify-center gap-2 disabled:opacity-60";
const buttonVariants: Record<ButtonVariant, string> = {
  primary: "button-primary",
  secondary: "button-secondary",
  ghost: "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800",
  danger: "bg-red-600 text-white hover:bg-red-700",
};
const buttonSizes: Record<ButtonSize, string> = {
  sm: "button-sm px-3 py-1.5 text-[13px]",
  md: "px-4 py-2 text-sm",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", extra = "") {
  return `${buttonBase} ${buttonVariants[variant]} ${buttonSizes[size]} ${extra}`.trim();
}

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function inputClass(hasError = false, extra = "") {
  return `field w-full border bg-white px-3.5 py-2.5 text-sm text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 ${
    hasError
      ? "border-red-500 dark:border-red-500"
      : "border-zinc-300 focus:border-brand-500 dark:border-zinc-700 dark:focus:border-brand-500"
  } ${extra}`.trim();
}

export const labelClass = "mb-1.5 block text-[13px] font-semibold text-zinc-700 dark:text-zinc-300";
export const hintClass = "mt-1 text-xs text-zinc-500 dark:text-zinc-400";
export const errorTextClass = "mt-1 text-xs text-red-700 dark:text-red-400";

export function Card({ className = "", children, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={`surface ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">{eyebrow}</div>}
        <h1 className="text-3xl font-bold tracking-[-0.045em] sm:text-[2.125rem] text-zinc-900 dark:text-zinc-100">{title}</h1>
        {description && <p className="mt-1.5 text-[15px] text-zinc-600 dark:text-zinc-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Alert({ variant = "error", children, className = "" }: { variant?: "error" | "success" | "info" | "warning"; children: ReactNode; className?: string }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
    info: "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300",
    warning: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200",
  }[variant];
  return (
    <div role={variant === "error" ? "alert" : "status"} className={`rounded-lg border px-3.5 py-2.5 text-sm ${styles} ${className}`}>
      {children}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-zinc-200/70 dark:bg-zinc-800 ${className}`} />;
}
