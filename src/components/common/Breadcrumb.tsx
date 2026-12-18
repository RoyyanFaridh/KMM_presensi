"use client";

import React from "react";
import Link from "next/link";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className = "" }: BreadcrumbProps) {
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={`min-w-0 overflow-hidden ${className}`}
    >
      <ol className="flex min-w-0 items-center gap-1 overflow-hidden">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li
              key={`${item.href ?? "current"}-${item.label}-${index}`}
              className={[
                "flex min-w-0 items-center gap-1",
                isLast ? "shrink" : "shrink-0",
              ].join(" ")}
            >
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="truncate rounded-sm text-[10px] text-secondary-text transition-colors hover:text-[#287A50] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/40"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className={`truncate text-[10px] ${
                    isLast
                      ? "font-medium text-primary-text"
                      : "text-secondary-text"
                  }`}
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              )}

              {!isLast && (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-2.5 w-2.5 shrink-0 text-[#9AA39D]"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m9 18 6-6-6-6"
                  />
                </svg>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumb;
