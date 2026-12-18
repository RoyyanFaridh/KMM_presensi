import React, { type ReactNode } from "react";

export interface InfoRowProps {
  label: string;
  value: ReactNode;
  className?: string;
}

export function InfoRow({ label, value, className = "" }: InfoRowProps) {
  return (
    <div
      className={[
        "flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-start sm:gap-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="shrink-0 text-[10px] font-medium text-secondary-text sm:w-32">
        {label}
      </span>

      <div className="min-w-0 wrap-break-word text-[11px] text-primary-text">
        {value}
      </div>
    </div>
  );
}

export default InfoRow;
