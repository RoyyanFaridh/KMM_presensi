import React, { forwardRef, useId, type InputHTMLAttributes } from "react";

export interface FormInputProps extends InputHTMLAttributes<HTMLInputElement> {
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

export const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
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
      required,
      "aria-describedby": ariaDescribedBy,
      ...rest
    },
    ref,
  ) => {
    const generatedId = useId();

    const inputId = id ?? `form-input-${generatedId}`;

    const helperId = `${inputId}-helper`;
    const errorId = `${inputId}-error`;

    const describedBy =
      [
        ariaDescribedBy,
        helperText ? helperId : undefined,
        error ? errorId : undefined,
      ]
        .filter(Boolean)
        .join(" ") || undefined;

    const inputClasses = [
      // Layout
      "w-full rounded-xl border bg-white",

      // Interaction
      "transition-colors duration-150",
      "focus:outline-none",
      "focus:ring-2",
      "focus:ring-[#65B98A]/30",
      "focus:border-[#287A50]",

      // Placeholder
      "placeholder:text-[#9AA39D]",

      // Disabled
      "disabled:cursor-not-allowed",
      "disabled:bg-[#F5F7F5]",
      "disabled:opacity-60",

      // Size
      SIZE_CLASSES[inputSize],

      // Validation
      error
        ? ["border-red-400", "focus:border-red-500", "focus:ring-red-200"].join(
            " ",
          )
        : ["border-[#E5EAE6]", "hover:border-[#287A50]/40"].join(" "),

      // Custom styles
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

            {required && (
              <span className="ml-0.5 text-red-500" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <input
          {...rest}
          ref={ref}
          id={inputId}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          aria-errormessage={error ? errorId : undefined}
          className={inputClasses}
        />

        {helperText && (
          <p id={helperId} className="mt-1 text-ui-xs text-secondary-text">
            {helperText}
          </p>
        )}

        {error && (
          <p id={errorId} role="alert" className="mt-1 text-ui-xs text-red-600">
            {error}
          </p>
        )}
      </div>
    );
  },
);

FormInput.displayName = "FormInput";

export default FormInput;
