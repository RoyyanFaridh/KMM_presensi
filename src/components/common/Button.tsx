import React, {
  forwardRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "danger-outline";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children?: ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary: [
    "border border-transparent",
    "bg-[#287A50] text-white shadow-xs",
    "hover:bg-[#206440]",
    "active:bg-[#181C1B]",
  ].join(" "),

  secondary: [
    "border border-transparent",
    "bg-[#E6F2EA] text-[#287A50]",
    "hover:bg-[#d4eadc]",
    "active:bg-[#c2e4cc]",
  ].join(" "),

  outline: [
    "border border-[#E5EAE6]",
    "bg-white text-[#202824] shadow-xs",
    "hover:border-[#65B98A]/40",
    "hover:bg-[#F0F4F1]",
    "active:bg-[#E5EAE6]",
  ].join(" "),

  ghost: [
    "border border-transparent",
    "bg-transparent text-[#78827C]",
    "hover:bg-[#F0F4F1]",
    "hover:text-[#202824]",
    "active:bg-[#E5EAE6]",
  ].join(" "),

  danger: [
    "border border-transparent",
    "bg-red-600 text-white shadow-xs",
    "hover:bg-red-700",
    "active:bg-red-800",
  ].join(" "),

  "danger-outline": [
    "border border-red-200",
    "bg-red-50 text-red-600",
    "hover:bg-red-100",
    "active:bg-red-200",
  ].join(" "),
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: "h-8 gap-1 rounded-lg px-2.5 text-[10px]",
  md: "h-9 gap-1.5 rounded-xl px-3.5 text-[11px] font-medium",
  lg: "h-10 gap-2 rounded-xl px-4 text-xs font-semibold",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      className = "",
      children,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const isDisabled = Boolean(disabled || isLoading);

    const buttonClasses = [
      // Layout
      "inline-flex shrink-0 items-center justify-center",
      "select-none",

      // Typography
      "font-medium",

      // Interaction
      "transition-colors duration-150",
      "focus-visible:outline-none",
      "focus-visible:ring-2",
      "focus-visible:ring-[#287A50]",
      "focus-visible:ring-offset-2",

      // Disabled state
      "disabled:cursor-not-allowed",
      "disabled:opacity-50",
      "disabled:shadow-none",

      // Variants and sizes
      VARIANT_STYLES[variant],
      SIZE_STYLES[size],

      // Custom styles
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={buttonClasses}
        {...props}
      >
        {isLoading ? (
          <>
            <svg
              className="h-3.5 w-3.5 shrink-0 animate-spin text-current"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />

              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              />
            </svg>

            <span className="sr-only">Memproses</span>
          </>
        ) : (
          leftIcon && (
            <span
              className="inline-flex shrink-0 items-center justify-center"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )
        )}

        {children && <span>{children}</span>}

        {!isLoading && rightIcon && (
          <span
            className="inline-flex shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            {rightIcon}
          </span>
        )}
      </button>
    );
  },
);

Button.displayName = "Button";

export default Button;
