import React, { type ReactNode } from "react";

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow = "SIKEMA",
  title,
  description,
  actions,
  className = "",
}: PageHeaderProps) {
  return (
    <header
      className={["flex flex-col gap-2", className].filter(Boolean).join(" ")}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-ui-sm font-bold uppercase tracking-[0.14em] text-[#287A50]">
            {eyebrow}
          </p>
        )}

        <div className="mt-1 flex flex-row items-start justify-between gap-2 sm:items-center sm:gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold tracking-tight text-primary-text sm:truncate sm:text-2xl">
              {title}
            </h1>

            {description && (
              <p className="mt-0.5 max-w-xl text-ui-sm leading-4 text-secondary-text sm:mt-1 sm:text-xs">
                {description}
              </p>
            )}
          </div>

          {actions && (
            <div className="flex w-fit max-w-full shrink-0 flex-wrap items-start justify-end gap-1.5 sm:gap-2">
              {actions}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default PageHeader;
