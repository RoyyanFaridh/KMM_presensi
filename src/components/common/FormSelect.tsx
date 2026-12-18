
"use client";

import React, {
  forwardRef,
  useId,
  type SelectHTMLAttributes,
} from "react";

export interface SelectOption<T extends string | number = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface FormSelectProps<T extends string | number = string>
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label?: string;
  helperText?: string;
  error?: string;
  inputSize?: "sm" | "md" | "lg";
  options: SelectOption<T>[];
  placeholder?: string;
  wrapperClassName?: string;
}

const SIZE_CLASSES = {
  sm: "h-8 px-2.5 text-[10px]",
  md: "h-9 px-3 text-[11px]",
  lg: "h-10 px-3.5 text-sm",
};

export const FormSelect = forwardRef<
  HTMLSelectElement,
  FormSelectProps
>(
  (
    {
      id,
      label,
      helperText,
      error,
      inputSize = "md",
      options,
      placeholder,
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
    const selectId = id ?? generatedId;
    const messageId = `${selectId}-message`;

    const description = error || helperText;

    const describedBy =
      [ariaDescribedBy, description ? messageId : undefined]
        .filter(Boolean)
        .join(" ") || undefined;

    const baseClasses = [
      "w-full rounded-xl border bg-white transition-colors duration-150 cursor-pointer",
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
            htmlFor={selectId}
            className="mb-1 block text-[11px] font-medium text-primary-text"
          >
            {label}
          </label>
        )}

        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={describedBy}
          className={baseClasses}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}

          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>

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

FormSelect.displayName = "FormSelect";

export default FormSelect;
