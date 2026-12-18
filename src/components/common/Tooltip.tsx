"use client";

import React, {
  cloneElement,
  isValidElement,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";

export interface TooltipProps {
  content: string;
  children: ReactNode;
  position?: "top" | "bottom" | "left" | "right";
  className?: string;
}

const POSITION_STYLES: Record<NonNullable<TooltipProps["position"]>, string> = {
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
  bottom: "left-1/2 top-full mt-2 -translate-x-1/2",
  left: "right-full top-1/2 mr-2 -translate-y-1/2",
  right: "left-full top-1/2 ml-2 -translate-y-1/2",
};

type TooltipChildProps = {
  "aria-describedby"?: string;
};

export function Tooltip({
  content,
  children,
  position = "top",
  className = "",
}: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const tooltipId = useId();

  const enhancedChildren = isValidElement<TooltipChildProps>(children)
    ? cloneElement(children as ReactElement<TooltipChildProps>, {
        "aria-describedby": [children.props["aria-describedby"], tooltipId]
          .filter(Boolean)
          .join(" "),
      })
    : children;

  if (!content.trim()) {
    return <>{children}</>;
  }

  return (
    <span
      className="relative inline-flex min-w-0"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setVisible(false);
        }
      }}
    >
      {enhancedChildren}

      <span
        id={tooltipId}
        role="tooltip"
        aria-hidden={!visible}
        className={[
          "pointer-events-none absolute z-50",
          "max-w-55 whitespace-normal wrap-break-word",
          "rounded-lg bg-charcoal",
          "px-2.5 py-1.5",
          "text-[10px] leading-4 text-white",
          "shadow-md",
          "transition-opacity duration-150",
          "motion-reduce:transition-none",
          visible ? "visible opacity-100" : "invisible opacity-0",
          POSITION_STYLES[position],
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {content}
      </span>
    </span>
  );
}

export default Tooltip;
