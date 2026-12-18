"use client";

import React, { forwardRef, type InputHTMLAttributes } from "react";

export interface SearchInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size"
> {
  inputSize?: "sm" | "md" | "lg";
  wrapperClassName?: string;
  onClear?: () => void;
}

const SIZE_CLASSES = {
  sm: "h-8 pl-8 pr-8 text-ui-sm",
  md: "h-9 pl-9 pr-9 text-ui-base",
  lg: "h-10 pl-10 pr-10 text-sm",
};

const ICON_SIZES = {
  sm: "h-3 w-3",
  md: "h-3.5 w-3.5",
  lg: "h-4 w-4",
};

const ICON_POSITIONS = {
  sm: "left-2.5",
  md: "left-3",
  lg: "left-3.5",
};

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      inputSize = "md",
      wrapperClassName = "",
      className = "",
      onClear,
      value,
      defaultValue,
      disabled,
      ...rest
    },
    ref,
  ) => {
    const hasValue =
      value !== undefined
        ? String(value).length > 0
        : defaultValue !== undefined
          ? String(defaultValue).length > 0
          : false;

    const baseClasses = [
      "w-full min-w-0 rounded-xl border border-border-green bg-card-bg",
      "font-normal text-primary-text",
      "placeholder:text-secondary-text/70",
      "transition-colors duration-150",
      "hover:border-primary-green/40",
      "focus:border-primary-green focus:outline-none",
      "focus:ring-2 focus:ring-accent-green/30",
      "disabled:cursor-not-allowed disabled:bg-main-bg disabled:opacity-60",
      SIZE_CLASSES[inputSize],
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div className={`relative min-w-0 ${wrapperClassName}`}>
        <span
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-secondary-text ${ICON_POSITIONS[inputSize]}`}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={ICON_SIZES[inputSize]}
          >
            <circle cx="11" cy="11" r="8" />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-4.35-4.35"
            />
          </svg>
        </span>

        <input
          ref={ref}
          type="search"
          value={value}
          defaultValue={defaultValue}
          disabled={disabled}
          className={baseClasses}
          {...rest}
        />

        {onClear && hasValue && (
          <button
            type="button"
            onClick={onClear}
            disabled={disabled}
            aria-label="Hapus pencarian"
            className={[
              "absolute right-2.5 top-1/2 -translate-y-1/2",
              "rounded-md text-secondary-text",
              "transition-colors duration-150",
              "hover:text-primary-text",
              "focus-visible:outline-none focus-visible:ring-2",
              "focus-visible:ring-accent-green/40",
              "disabled:cursor-not-allowed disabled:opacity-50",
            ].join(" ")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={ICON_SIZES[inputSize]}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M18 6 6 18M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>
    );
  },
);

SearchInput.displayName = "SearchInput";

export default SearchInput;
