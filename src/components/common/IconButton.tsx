import React, {
  forwardRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

export type IconButtonVariant = "neutral" | "danger" | "primary" | "ghost";

export type IconButtonSize = "sm" | "md" | "lg";

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> {
  label: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  bordered?: boolean;
  isLoading?: boolean;
  children: ReactNode;
}

const VARIANT_STYLES: Record<IconButtonVariant, string> = {
  neutral: [
    "text-[#78827C]",
    "hover:border-[#E5EAE6]",
    "hover:bg-[#F0F4F1]",
    "hover:text-[#202824]",
    "active:bg-[#E5EAE6]",
  ].join(" "),

  danger: [
    "text-red-500",
    "hover:border-red-200",
    "hover:bg-red-50",
    "hover:text-red-600",
    "active:bg-red-100",
  ].join(" "),

  primary: [
    "text-[#287A50]",
    "hover:border-[#65B98A]/30",
    "hover:bg-[#E6F2EA]",
    "hover:text-[#206440]",
    "active:bg-[#c2e4cc]",
  ].join(" "),

  ghost: [
    "text-[#78827C]",
    "hover:bg-[#F0F4F1]",
    "hover:text-[#202824]",
    "active:bg-[#E5EAE6]",
  ].join(" "),
};

const SIZE_STYLES: Record<IconButtonSize, string> = {
  sm: "h-7 w-7 rounded-lg",
  md: "h-8 w-8 rounded-xl",
  lg: "h-9 w-9 rounded-xl",
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      label,
      variant = "neutral",
      size = "md",
      bordered = false,
      isLoading = false,
      disabled,
      className = "",
      children,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const isDisabled = Boolean(disabled || isLoading);

    const borderStyle = bordered
      ? "border border-[#E5EAE6] bg-white shadow-xs"
      : "border border-transparent";

    return (
      <button
        {...props}
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-label={label}
        aria-busy={isLoading || undefined}
        title={label}
        className={[
          // Exact layout and centering
          "relative box-border",
          "inline-grid shrink-0 place-items-center",
          "p-0 leading-none select-none",

          // Interaction
          "transition-colors duration-150",
          "focus-visible:outline-none",
          "focus-visible:ring-2",
          "focus-visible:ring-[#287A50]",
          "focus-visible:ring-offset-2",

          // Disabled
          "disabled:cursor-not-allowed",
          "disabled:opacity-50",

          // Size and appearance
          SIZE_STYLES[size],
          borderStyle,
          VARIANT_STYLES[variant],

          // Custom styles
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <span
          className={[
            "grid h-4 w-4 shrink-0",
            "place-items-center",
            "leading-none",
            "[&>svg]:block",
            "[&>svg]:h-full",
            "[&>svg]:w-full",
            "[&>svg]:shrink-0",
          ].join(" ")}
          aria-hidden="true"
        >
          {isLoading ? (
            <svg
              className="animate-spin text-current motion-reduce:animate-none"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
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
          ) : (
            children
          )}
        </span>
      </button>
    );
  },
);

IconButton.displayName = "IconButton";

export default IconButton;
