"use client";

import React, { useEffect, useRef, useState, type KeyboardEvent } from "react";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterDropdownProps {
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function FilterDropdown({
  label,
  options,
  value,
  onChange,
  placeholder = "Semua",
  className = "",
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);

  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selected = options.find((option) => option.value === value);

  function getMenuItems() {
    return Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]:not(:disabled)',
      ) ?? [],
    );
  }

  function closeMenu(restoreFocus = false) {
    setOpen(false);

    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        closeMenu();
      }
    }

    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function selectOption(nextValue: string) {
    onChange(nextValue);
    closeMenu(true);
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const menuItems = getMenuItems();

    if (!menuItems.length) return;

    const currentIndex = menuItems.indexOf(
      document.activeElement as HTMLButtonElement,
    );

    let nextIndex = currentIndex;

    switch (event.key) {
      case "ArrowDown":
        nextIndex = (currentIndex + 1) % menuItems.length;
        break;

      case "ArrowUp":
        nextIndex = (currentIndex - 1 + menuItems.length) % menuItems.length;
        break;

      case "Home":
        nextIndex = 0;
        break;

      case "End":
        nextIndex = menuItems.length - 1;
        break;

      default:
        return;
    }

    event.preventDefault();
    menuItems[nextIndex]?.focus();
  }

  useEffect(() => {
    if (!open) return;

    const currentOptionIndex = options.findIndex(
      (option) => option.value === value,
    );

    const menuItems = getMenuItems();
    menuItems[currentOptionIndex + 1]?.focus();
  }, [open]);

  return (
    <div
      ref={ref}
      className={["relative inline-block", className].filter(Boolean).join(" ")}
    >
      {/* Trigger */}
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${label}: ${selected?.label ?? placeholder}`}
        aria-haspopup="menu"
        aria-expanded={open}
        title={`${label}: ${selected?.label ?? placeholder}`}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleTriggerKeyDown}
        className={[
          "inline-flex h-9 max-w-full items-center justify-center gap-1.5",
          "rounded-xl border border-border-green",
          "bg-white px-3 text-ui-base font-normal text-primary-text",
          "shadow-xs transition-colors duration-150",
          "hover:border-primary-green/40 hover:bg-main-bg",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-accent-green/30",
        ].join(" ")}
      >
        {/* Filter icon */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <path d="M4 7h16" />
          <path d="M7 12h10" />
          <path d="M10 17h4" />
          <circle cx="8" cy="7" r="1.5" fill="white" />
          <circle cx="15" cy="12" r="1.5" fill="white" />
          <circle cx="12" cy="17" r="1.5" fill="white" />
        </svg>

        {/* Text hanya tampil pada desktop */}
        <span className="hidden sm:inline">Filter</span>

        {/* Informasi pilihan untuk screen reader */}
        <span className="sr-only">
          {label}: {selected?.label ?? placeholder}
        </span>

        {/* Indikator pilihan aktif */}
        {value && (
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary-green"
            aria-hidden="true"
          />
        )}

        {/* Chevron */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={[
            "h-3 w-3 shrink-0 transition-transform duration-150",
            "motion-reduce:transition-none",
            open ? "rotate-180" : "",
          ].join(" ")}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* Dropdown menu */}
      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Pilihan ${label}`}
          onKeyDown={handleMenuKeyDown}
          className={[
            "absolute left-0 z-50 mt-1 min-w-40",
            "max-w-[min(240px,calc(100vw-2rem))]",
            "rounded-xl border border-border-green",
            "bg-white py-1 shadow-lg",
          ].join(" ")}
        >
          {/* Reset pilihan */}
          <button
            type="button"
            role="menuitem"
            onClick={() => selectOption("")}
            className={[
              "flex w-full items-center justify-between gap-3",
              "px-3.5 py-2 text-left text-ui-base",
              "transition-colors hover:bg-main-bg",
              "focus-visible:bg-main-bg focus-visible:outline-none",
              !value ? "font-medium text-primary-green" : "text-primary-text",
            ].join(" ")}
          >
            <span className="min-w-0 wrap-break-word">{placeholder}</span>

            {!value && (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m5 12 4 4L19 6"
                />
              </svg>
            )}
          </button>

          {options.map((option) => {
            const isSelected = option.value === value;

            return (
              <button
                key={option.value}
                type="button"
                role="menuitem"
                aria-current={isSelected ? "true" : undefined}
                onClick={() => selectOption(option.value)}
                className={[
                  "flex w-full items-center justify-between gap-3",
                  "px-3.5 py-2 text-left text-ui-base",
                  "transition-colors hover:bg-main-bg",
                  "focus-visible:bg-main-bg focus-visible:outline-none",
                  isSelected
                    ? "font-medium text-primary-green"
                    : "text-primary-text",
                ].join(" ")}
              >
                <span className="min-w-0 wrap-break-word">{option.label}</span>

                {isSelected && (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m5 12 4 4L19 6"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default FilterDropdown;
