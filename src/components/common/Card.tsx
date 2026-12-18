import React, { type HTMLAttributes, type ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
  bordered?: boolean;
}

interface CardSectionProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
}

export function Card({
  children,
  className = "",
  bordered = true,
  ...props
}: CardProps) {
  return (
    <div
      {...props}
      className={[
        "min-w-0 overflow-hidden",
        "rounded-2xl bg-white shadow-xs",
        bordered ? "border border-border-green" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  children,
  className = "",
  ...props
}: CardSectionProps) {
  return (
    <div
      {...props}
      className={[
        "flex min-w-0 shrink-0",
        "items-center justify-between gap-3",
        "border-b border-border-green",
        "px-4 py-3 sm:px-5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

export function CardBody({
  children,
  className = "",
  ...props
}: CardSectionProps) {
  return (
    <div
      {...props}
      className={["min-w-0 p-4 sm:p-5", className].filter(Boolean).join(" ")}
    >
      {children}
    </div>
  );
}

export function CardFooter({
  children,
  className = "",
  ...props
}: CardSectionProps) {
  return (
    <div
      {...props}
      className={[
        "flex min-w-0 shrink-0",
        "items-center justify-between gap-3",
        "border-t border-border-green",
        "bg-main-bg",
        "px-4 py-3 sm:px-5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

export default Card;
