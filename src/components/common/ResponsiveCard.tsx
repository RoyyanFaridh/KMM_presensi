import React, { type HTMLAttributes, type ReactNode } from "react";

export interface ResponsiveCardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  headerAction?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  bordered?: boolean;
  hoverable?: boolean;
  className?: string;
}

export function ResponsiveCard({
  title,
  description,
  headerAction,
  children,
  footer,
  bordered = true,
  hoverable = false,
  className = "",
  ...props
}: ResponsiveCardProps) {
  const hasHeader = Boolean(title || description || headerAction);

  return (
    <div
      {...props}
      className={[
        "min-w-0 overflow-hidden",
        "rounded-2xl bg-white shadow-xs",

        bordered ? "border border-border-green" : "",

        hoverable
          ? [
              "transition-shadow duration-200",
              "hover:shadow-md",
              "motion-reduce:transition-none",
            ].join(" ")
          : "",

        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {hasHeader && (
        <div
          className={[
            "flex min-w-0",
            "items-start justify-between gap-3",
            "border-b border-border-green",
            "px-4 py-3 sm:px-5",
          ].join(" ")}
        >
          <div className="min-w-0 flex-1">
            {title && (
              <h3 className="wrap-break-word text-[12px] font-semibold text-primary-text">
                {title}
              </h3>
            )}

            {description && (
              <p className="mt-0.5 wrap-break-word text-[10px] leading-4 text-secondary-text">
                {description}
              </p>
            )}
          </div>

          {headerAction && (
            <div className="flex max-w-full shrink-0 flex-wrap items-center justify-end gap-2">
              {headerAction}
            </div>
          )}
        </div>
      )}

      <div className="min-w-0 p-4 sm:p-5">{children}</div>

      {footer && (
        <div
          className={[
            "min-w-0",
            "border-t border-border-green",
            "bg-main-bg",
            "px-4 py-3 sm:px-5",
          ].join(" ")}
        >
          {footer}
        </div>
      )}
    </div>
  );
}

export default ResponsiveCard;
