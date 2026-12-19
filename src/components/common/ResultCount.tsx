import React from "react";

export interface ResultCountProps {
  count: number;
  label: string;
  className?: string;
}

export function ResultCount({
  count,
  label,
  className = "",
}: ResultCountProps) {
  const safeCount = Math.max(0, count);

  return (
    <div
      className={[
        "inline-flex w-fit items-center gap-1.5",
        "rounded-full border border-light-green bg-light-green",
        "px-3 py-1.5 my-2",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="relative inline-flex h-2.5 w-2.5 shrink-0 items-center justify-center">
        <span className="absolute h-2 w-2 animate-ping rounded-full bg-primary-green opacity-50 motion-reduce:animate-none" />
        <span className="relative h-1.5 w-1.5 rounded-full bg-primary-green" />
      </span>

      <span className="text-ui-sm font-bold tabular-nums text-primary-green">
        {safeCount.toLocaleString("id-ID")}
      </span>

      <span className="text-ui-sm font-medium text-primary-green">{label}</span>
    </div>
  );
}

export default ResultCount;
