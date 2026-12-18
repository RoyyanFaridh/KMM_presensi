import React, { type HTMLAttributes, type ReactNode } from "react";

export interface StatCardProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> {
  icon?: ReactNode;
  iconBg?: string;
  label: string;
  value: string | number;
  description?: string;
  trend?: {
    value: string;
    positive: boolean;
  };
  className?: string;
  size?: "sm" | "md";
}

export function StatCard({
  icon,
  iconBg = "bg-[#E6F2EA]",
  label,
  value,
  description,
  trend,
  className = "",
  size = "md",
  ...props
}: StatCardProps) {
  const isCompact = size === "sm";

  return (
    <div
      {...props}
      className={[
        "min-w-0 overflow-hidden rounded-2xl",
        "border border-border-green bg-white",
        "transition-shadow duration-200 hover:shadow-xs",
        "motion-reduce:transition-none",
        isCompact ? "p-3 sm:p-3.5" : "p-3.5 sm:p-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-medium uppercase tracking-wider text-secondary-text">
            {label}
          </p>

          <p
            className={[
              "mt-1 wrap-break-word font-bold tracking-tight text-primary-text",
              "tabular-nums",
              isCompact ? "text-lg sm:text-xl" : "text-xl sm:text-2xl",
            ].join(" ")}
          >
            {value}
          </p>

          {description && (
            <p className="mt-0.5 wrap-break-word text-[9px] leading-4 text-secondary-text">
              {description}
            </p>
          )}

          {trend && (
            <p
              className={[
                "mt-1 flex flex-wrap items-center gap-1 text-[9px] font-medium",
                trend.positive ? "text-[#287A50]" : "text-red-600",
              ].join(" ")}
            >
              <span aria-hidden="true">{trend.positive ? "▲" : "▼"}</span>

              <span>{trend.value}</span>

              <span className="sr-only">
                {trend.positive ? "Tren meningkat" : "Tren menurun"}
              </span>
            </p>
          )}
        </div>

        {icon && (
          <div
            className={[
              "flex shrink-0 items-center justify-center",
              "rounded-xl",
              iconBg,
              "[&>svg]:h-5 [&>svg]:w-5",
              isCompact ? "h-8 w-8" : "h-9 w-9 sm:h-10 sm:w-10",
            ].join(" ")}
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

export default StatCard;
