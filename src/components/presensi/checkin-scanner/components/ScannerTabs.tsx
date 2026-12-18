import React from "react";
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
  return (
    <div className="flex items-center gap-1.5 border-b border-gray-200 bg-gray-50/50 px-4 pt-2">
      <button
        type="button"
        onClick={() => onModeChange("manual")}
        disabled={disabled}
        className={`flex items-center gap-2 border-b-2 px-3 py-2 text-ui-lg font-semibold transition-all ${
          activeMode === "manual"
            ? "border-teal-600 text-teal-700"
            : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
        } disabled:opacity-50`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-3.5 w-3.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z"
          />
        </svg>
        <span>Scanner Manual (Kamera)</span>
      </button>

      <button
        type="button"
        onClick={() => onModeChange("alat")}
        disabled={disabled}
        className={`flex items-center gap-2 border-b-2 px-3 py-2 text-ui-lg font-semibold transition-all ${
          activeMode === "alat"
            ? "border-teal-600 text-teal-700"
            : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
        } disabled:opacity-50`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-3.5 w-3.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75v-.75ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h3v3h-3v-3ZM13.5 19.5h3v-3m3 3v-3h-3m3 3h-3"
          />
        </svg>
        <span>Scanner Alat (Barcode HID)</span>
      </button>
    </div>
  );
}
