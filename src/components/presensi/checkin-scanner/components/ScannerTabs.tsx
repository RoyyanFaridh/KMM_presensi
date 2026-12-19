"use client";

import { Tabs } from "../../../../components/common";
import type { TabItem } from "../../../../components/common";
import type { ScannerMode } from "../types";

interface ScannerTabsProps {
  activeMode: ScannerMode;
  onModeChange: (mode: ScannerMode) => void;
  disabled?: boolean;
}

export function ScannerTabs({
  activeMode,
  onModeChange,
  disabled = false,
}: ScannerTabsProps) {
  const items: TabItem[] = [
    {
      key: "manual",
      label: "Scanner Kamera",
      panel: null,
    },
    {
      key: "alat",
      label: "Scanner Alat ",
      panel: null,
    },
  ];

  return (
    <div
      className={[
        "min-w-0",
        disabled ? "pointer-events-none opacity-60" : "",
      ].join(" ")}
      aria-busy={disabled}
    >
      <Tabs
        items={items}
        selectedKey={activeMode}
        onChange={(key) => {
          if (disabled) return;

          if (key === "manual" || key === "alat") {
            onModeChange(key);
          }
        }}
        className="px-2 sm:px-3"
      />
    </div>
  );
}

export default ScannerTabs;
