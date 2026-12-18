import React from "react";

export interface SkeletonProps {
  className?: string;
  count?: number;
  circle?: boolean;
}

export function Skeleton({
  className = "",
  count = 1,
  circle = false,
}: SkeletonProps) {
  const safeCount = Math.max(0, Math.floor(count));

  const base = [
    "min-w-0 animate-pulse bg-border-green motion-reduce:animate-none",
    circle ? "rounded-full" : "rounded-lg",
    className || (circle ? "h-10 w-10" : "h-4 w-full"),
  ]
    .filter(Boolean)
    .join(" ");

  if (safeCount === 0) return null;

  if (safeCount === 1) {
    return <div className={base} aria-hidden="true" />;
  }

  return (
    <div className="flex min-w-0 flex-col gap-2" aria-hidden="true">
      {Array.from({ length: safeCount }).map((_, index) => (
        <div key={index} className={base} />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div
      className={[
        "min-w-0 overflow-hidden rounded-2xl",
        "border border-border-green bg-white p-4 shadow-xs sm:p-5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
    >
      <div className="mb-3 h-4 w-2/5 animate-pulse rounded-lg bg-border-green motion-reduce:animate-none" />

      <div className="mb-2 h-7 w-3/5 animate-pulse rounded-lg bg-border-green motion-reduce:animate-none" />

      <div className="h-3 w-4/5 animate-pulse rounded-lg bg-border-green motion-reduce:animate-none" />
    </div>
  );
}

export function SkeletonTable({
  rows = 5,
  cols = 4,
}: {
  rows?: number;
  cols?: number;
}) {
  const safeRows = Math.max(0, Math.floor(rows));
  const safeCols = Math.max(1, Math.floor(cols));

  return (
    <div
      className="min-w-0 overflow-hidden rounded-2xl border border-border-green bg-white shadow-xs"
      aria-hidden="true"
    >
      <div className="border-b border-border-green bg-main-bg px-4 py-3">
        <div className="flex min-w-0 gap-4">
          {Array.from({ length: safeCols }).map((_, index) => (
            <div
              key={index}
              className="h-3 min-w-0 flex-1 animate-pulse rounded bg-border-green motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>

      {Array.from({ length: safeRows }).map((_, rowIndex) => (
        <div
          key={rowIndex}
          className="border-b border-border-green px-4 py-3 last:border-0"
        >
          <div className="flex min-w-0 gap-4">
            {Array.from({ length: safeCols }).map((_, colIndex) => (
              <div
                key={colIndex}
                className="h-4 min-w-0 flex-1 animate-pulse rounded bg-border-green motion-reduce:animate-none"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default Skeleton;
