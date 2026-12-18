"use client";

import React, { forwardRef, useId, type TextareaHTMLAttributes } from "react";

export interface FormTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  wrapperClassName?: string;
}

export const FormTextarea = forwardRef<HTMLTextAreaElement, FormTextareaProps>(
  (
    {
      id,
      label,
      helperText,
      error,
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
    const textareaId = id ?? generatedId;
    const messageId = `${textareaId}-message`;

    const description = error || helperText;

    const describedBy =
      [ariaDescribedBy, description ? messageId : undefined]
        .filter(Boolean)
        .join(" ") || undefined;

    const baseClasses = [
      "w-full rounded-xl border bg-white px-3 py-2 text-[11px] transition-colors duration-150",
      "placeholder:text-[#9AA39D]",
      "focus:outline-none focus:ring-2 focus:ring-accent-green/30 focus:border-[#287A50]",
      "disabled:cursor-not-allowed disabled:bg-main-bg disabled:opacity-60",
      "resize-y min-h-[80px]",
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
            htmlFor={textareaId}
            className="mb-1 block text-[11px] font-medium text-primary-text"
          >
            {label}
          </label>
        )}

        <textarea
          ref={ref}
          id={textareaId}
          disabled={disabled}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={describedBy}
          className={baseClasses}
          {...rest}
        />

        {description && (
          <p
            id={messageId}
            className={`mt-1 text-[9px] ${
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

FormTextarea.displayName = "FormTextarea";

export default FormTextarea;
