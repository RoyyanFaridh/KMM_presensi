import React, { type ReactNode } from "react";

export interface SectionHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  description,
  actions,
  className = "",
}: SectionHeaderProps) {
  return (
    <div
      className={["flex flex-wrap items-start justify-between gap-3", className]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="min-w-0 flex-1">
        <h2 className="wrap-break-word text-[13px] font-semibold text-primary-text">
          {title}
        </h2>

        {description && (
          <p className="mt-0.5 wrap-break-word text-[11px] leading-4 text-secondary-text">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

export default SectionHeader;
