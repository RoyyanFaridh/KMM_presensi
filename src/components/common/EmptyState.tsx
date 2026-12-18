
import React, { type ReactNode } from "react";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  const defaultIcon = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-5 w-5 text-[#287A50]"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );

  return (
    <div
      className={[
        "mx-auto flex w-full min-w-0 max-w-sm",
        "flex-col items-center px-6 py-8 text-center",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className="mb-2.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F2EA]"
        aria-hidden="true"
      >
        {icon ?? defaultIcon}
      </div>

      <h3 className="wrap-break-word text-ui-lg font-semibold text-primary-text">
        {title}
      </h3>

      {description && (
        <p className="mt-1 wrap-break-word text-ui-base leading-4.5 text-secondary-text">
          {description}
        </p>
      )}

      {action && (
        <div className="mt-4 flex max-w-full flex-wrap items-center justify-center gap-2">
          {action}
        </div>
      )}
    </div>
  );
}

export default EmptyState;
