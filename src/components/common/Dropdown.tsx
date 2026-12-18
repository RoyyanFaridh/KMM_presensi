"use client";

import React, {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";

export interface DropdownItem {
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  divider?: boolean;
  icon?: ReactNode;
}

export interface DropdownProps {
  trigger: ReactNode;
  items: DropdownItem[];
  align?: "left" | "right";
  className?: string;
}

export function Dropdown({
  trigger,
  items,
  align = "right",
  className = "",
}: DropdownProps) {
  const [open, setOpen] = useState(false);

  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  function getMenuItems() {
    return Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"]):not(:disabled)',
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

    const firstItem = getMenuItems()[0];
    firstItem?.focus();

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function handleTriggerKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen((current) => !current);
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
    }
  }

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const menuItems = getMenuItems();
    const currentIndex = menuItems.indexOf(
      document.activeElement as HTMLElement,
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

  function handleItemClick(item: DropdownItem) {
    if (item.disabled || item.divider) return;

    item.onClick?.();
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
        {trigger}
      </div>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          onKeyDown={handleMenuKeyDown}
          className={[
            "absolute z-50 mt-1 min-w-45",
            "rounded-xl border border-border-green",
            "bg-white py-1 shadow-lg",
            "transition-all duration-150 motion-reduce:transition-none",
            align === "right"
              ? "right-0 origin-top-right"
              : "left-0 origin-top-left",
          ].join(" ")}
        >
          {items.map((item, index) => {
            if (item.divider) {
              return (
                <div
                  key={`divider-${index}`}
                  role="separator"
                  className="my-1 border-t border-border-green"
                />
              );
            }

            const itemClassName = [
              "flex w-full items-center gap-2",
              "px-3.5 py-2 text-left text-[11px]",
              "transition-colors duration-100",
              "focus-visible:outline-none focus-visible:bg-[#F5F7F5]",
              item.disabled
                ? "cursor-not-allowed opacity-40"
                : "text-[#202824] hover:bg-[#F5F7F5] active:bg-[#E5EAE6]",
            ].join(" ");

            const content = (
              <>
                {item.icon && (
                  <span
                    className="flex h-3.5 w-3.5 shrink-0 items-center justify-center text-secondary-text"
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                )}

                <span className="min-w-0 wrap-break-word">{item.label}</span>
              </>
            );

            if (item.href && !item.disabled) {
              return (
                <a
                  key={`${item.label}-${index}`}
                  href={item.href}
                  role="menuitem"
                  className={itemClassName}
                  onClick={() => {
                    item.onClick?.();
                    closeMenu();
                  }}
                >
                  {content}
                </a>
              );
            }

            return (
              <button
                key={`${item.label}-${index}`}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => handleItemClick(item)}
                className={itemClassName}
              >
                {content}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Dropdown;
