"use client";

import React, {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { IconButton } from "./IconButton";

export interface ActionMenuItem {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: "default" | "danger";
  icon?: ReactNode;
}

export interface ActionMenuProps {
  items: ActionMenuItem[];
  trigger?: ReactNode;
  align?: "left" | "right";
  className?: string;
}

export function ActionMenu({
  items,
  trigger,
  align = "right",
  className = "",
}: ActionMenuProps) {
  const [open, setOpen] = useState(false);

  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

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

    getMenuItems()[0]?.focus();

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen((current) => !current);
    }

    if (event.key === "ArrowDown") {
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

  function handleItemClick(item: ActionMenuItem) {
    if (item.disabled) return;

    item.onClick();
    closeMenu();
  }

  return (
    <div
      ref={ref}
      className={["relative inline-block", className].filter(Boolean).join(" ")}
    >
      <div
        ref={triggerRef}
        role="button"
        tabIndex={0}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleTriggerKeyDown}
        className="cursor-pointer"
      >
        {trigger ?? (
          <IconButton
            variant="neutral"
            size="sm"
            label="Menu opsi"
            bordered
            aria-expanded={open}
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <circle cx="12" cy="5" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="12" cy="19" r="1.5" />
            </svg>
          </IconButton>
        )}
      </div>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          onKeyDown={handleMenuKeyDown}
          className={[
            "absolute z-50 mt-1 min-w-40",
            "rounded-xl border border-border-green",
            "bg-white py-1 shadow-lg",
            "transition-all duration-150 motion-reduce:transition-none",
            align === "right"
              ? "right-0 origin-top-right"
              : "left-0 origin-top-left",
          ].join(" ")}
        >
          {items.map((item, index) => (
            <button
              key={`${item.label}-${index}`}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => handleItemClick(item)}
              className={[
                "flex w-full items-center gap-2",
                "px-3.5 py-2 text-left text-[11px]",
                "transition-colors duration-100",
                "focus-visible:outline-none focus-visible:bg-main-bg",
                item.disabled
                  ? "cursor-not-allowed opacity-40"
                  : item.variant === "danger"
                    ? "text-red-600 hover:bg-red-50 active:bg-red-100"
                    : "text-primary-text hover:bg-main-bg active:bg-border-green",
              ].join(" ")}
            >
              {item.icon && (
                <span
                  className="flex h-3.5 w-3.5 shrink-0 items-center justify-center"
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
              )}

              <span className="min-w-0 wrap-break-word">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ActionMenu;
