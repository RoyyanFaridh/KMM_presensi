import React, { type ReactNode } from "react";

export interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

export function PageContainer({
  children,
  className = "",
}: PageContainerProps) {
  return (
    <main className="min-h-dvh w-full min-w-0 bg-main-bg">
      <div
        className={[
          "mx-auto flex min-w-0 w-full max-w-full flex-col gap-5",
          "px-4 py-6 sm:px-6 md:px-7 lg:px-8",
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
