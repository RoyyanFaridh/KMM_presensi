"use client";

import React, {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

export interface TabItem {
  key: string;
  label: string;
  panel: ReactNode;
  badge?: string | number;
}

export interface TabsProps {
  items: TabItem[];
  selectedKey?: string;
  onChange?: (key: string) => void;
  className?: string;
}

export function Tabs({
  items,
  selectedKey,
  onChange,
  className = "",
}: TabsProps) {
  const generatedId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [internal, setInternal] = useState(items[0]?.key ?? "");

  const isControlled = selectedKey !== undefined;
  const requestedActive = isControlled ? selectedKey : internal;

  const active =
    items.find((item) => item.key === requestedActive)?.key ??
    items[0]?.key ??
    "";

  const activePanel = items.find((item) => item.key === active)?.panel;

  function getTabId(key: string) {
    return `tab-${generatedId}-${key}`;
  }

  function getPanelId(key: string) {
    return `tabpanel-${generatedId}-${key}`;
  }

  function select(key: string) {
    if (!isControlled) {
      setInternal(key);
    }

    onChange?.(key);
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (!items.length) return;

    let nextIndex = index;

    switch (event.key) {
      case "ArrowRight":
        nextIndex = (index + 1) % items.length;
        break;

      case "ArrowLeft":
        nextIndex = (index - 1 + items.length) % items.length;
        break;

      case "Home":
        nextIndex = 0;
        break;

      case "End":
        nextIndex = items.length - 1;
        break;

      default:
        return;
    }

    event.preventDefault();

    const nextTab = items[nextIndex];
    if (!nextTab) return;

    select(nextTab.key);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="flex min-w-0 flex-col">
      <div
        role="tablist"
        aria-label="Navigasi konten"
        className={[
          "flex min-w-0 overflow-x-auto",
          "border-b border-border-green",
          "scrollbar-thin",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {items.map((tab, index) => {
          const isActive = tab.key === active;

          return (
            <button
              key={tab.key}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={getTabId(tab.key)}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={getPanelId(tab.key)}
              tabIndex={isActive ? 0 : -1}
              onClick={() => select(tab.key)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={[
                "flex shrink-0 items-center gap-1.5",
                "border-b-2 px-4 py-2.5",
                "text-ui-base font-medium",
                "transition-colors duration-150",
                "motion-reduce:transition-none",
                "focus-visible:outline-none focus-visible:ring-2",
                "focus-visible:ring-inset focus-visible:ring-[#287A50]",
                isActive
                  ? "border-[#287A50] text-[#287A50]"
                  : "border-transparent text-secondary-text hover:text-primary-text",
              ].join(" ")}
            >
              <span>{tab.label}</span>

              {tab.badge !== undefined && (
                <span
                  className={[
                    "inline-flex h-4 min-w-4 items-center justify-center",
                    "rounded-full px-1 text-[8px] font-bold",
                    isActive
                      ? "bg-[#287A50] text-white"
                      : "bg-border-green text-secondary-text",
                  ].join(" ")}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {active && (
        <div
          id={getPanelId(active)}
          role="tabpanel"
          aria-labelledby={getTabId(active)}
          tabIndex={0}
          className={[
            "mt-4 min-w-0",
            "focus-visible:outline-none focus-visible:ring-2",
            "focus-visible:ring-[#287A50]",
          ].join(" ")}
        >
          {activePanel}
        </div>
      )}
    </div>
  );
}

export default Tabs;
