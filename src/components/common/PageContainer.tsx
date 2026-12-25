import React, { type ReactNode } from "react";

export interface PageContainerProps {
  children: ReactNode;
  className?: string;
  fullHeight?: boolean;
}

export function PageContainer({
  children,
  className = "",
  fullHeight = false,
}: PageContainerProps) {
  return (
    <main
      className={[
        "w-full min-w-0 bg-main-bg",
        fullHeight ? "h-full min-h-0 overflow-hidden" : "min-h-dvh",
      ].join(" ")}
    >
      <div
        className={[
          "mx-auto flex min-w-0 w-full max-w-full flex-col gap-5",
          fullHeight
            ? "h-full min-h-0 overflow-hidden px-4 pt-6 pb-4 sm:px-6 md:px-7 lg:px-8"
            : "px-4 py-6 sm:px-6 md:px-7 lg:px-8",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </div>
    </main>
  );
}

export default PageContainer;