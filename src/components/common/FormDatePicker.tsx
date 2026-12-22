"use client";

import React, { forwardRef, useId, type InputHTMLAttributes } from "react";

export interface FormDatePickerProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size"
> {
  label?: string;
  helperText?: string;
  error?: string;
  inputSize?: "sm" | "md" | "lg";
  wrapperClassName?: string;
}

const SIZE_CLASSES = {
  sm: "h-8 px-2.5 text-[10px]",
  md: "h-9 px-3 text-[11px]",
  lg: "h-10 px-3.5 text-sm",
};

export const FormDatePicker = forwardRef<HTMLInputElement, FormDatePickerProps>(
  (
    {
      id,
      label,
      helperText,
      error,
      inputSize = "md",
      wrapperClassName = "",
      className = "",
      disabled,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      ...rest
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const messageId = `${inputId}-message`;

    const description = error || helperText;

    const describedBy =
      [ariaDescribedBy, description ? messageId : undefined]
        .filter(Boolean)
        .join(" ") || undefined;

    const baseClasses = [
      "w-full rounded-xl border bg-white transition-colors duration-150",
      "focus:outline-none focus:ring-2 focus:ring-accent-green/30 focus:border-[#287A50]",
      "disabled:cursor-not-allowed disabled:bg-main-bg disabled:opacity-60",
      SIZE_CLASSES[inputSize],
      error
        ? "border-red-400 focus:border-red-500 focus:ring-red-200"
        : "border-border-green hover:border-[#287A50]/40",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div className={wrapperClassName}>
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1 block text-ui-base font-medium text-primary-text"
          >
            {label}
          </label>
        )}

        <input
          ref={ref}
          id={inputId}
          type="date"
          disabled={disabled}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={describedBy}
          className={baseClasses}
          {...rest}
        />

        {description && (
          <p
            id={messageId}
            className={`mt-1 text-ui-xs ${
              error ? "text-red-600" : "text-secondary-text"
            }`}
          >
            {description}
          </p>
        )}
      </div>
    );
  },
);

FormDatePicker.displayName = "FormDatePicker";

export default FormDatePicker;
