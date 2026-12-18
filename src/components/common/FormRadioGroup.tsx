"use client";

import React, { useId } from "react";

export type FormRadioOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type FormRadioGroupProps = {
  name: string;
  label: string;
  options: FormRadioOption[];
  value: string;
  onChange: (value: string) => void;
  helperText?: string;
  error?: string;
};

export function FormRadioGroup({
  name,
  label,
  options,
  value,
  onChange,
  helperText,
  error,
}: FormRadioGroupProps) {
  const generatedId = useId();
  const messageId = `${generatedId}-message`;
  const description = error || helperText;

  return (
    <fieldset
      className="min-w-0"
      aria-invalid={error ? true : undefined}
      aria-describedby={description ? messageId : undefined}
    >
      <legend className="mb-2 text-ui-sm font-medium text-primary-text">
        {label}
      </legend>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map((option) => {
          const selected = value === option.value;

          return (
            <label
              key={option.value}
              className={[
                "flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2",
                "transition-colors duration-150",
                option.disabled
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer",
                selected
                  ? "border-[#287A50] bg-[#E6F2EA] text-[#287A50]"
                  : "border-border-green bg-white text-secondary-text hover:bg-main-bg",
              ].join(" ")}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                disabled={option.disabled}
                onChange={() => onChange(option.value)}
                className="h-3.5 w-3.5 shrink-0 accent-[#287A50] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/40 focus-visible:ring-offset-2"
              />

              <span className="min-w-0 text-ui-sm font-medium leading-4">
                {option.label}
              </span>
            </label>
          );
        })}
      </div>

      {description && (
        <p
          id={messageId}
          className={`mt-1.5 text-ui-xs leading-4 ${
            error ? "text-red-600" : "text-secondary-text"
          }`}
        >
          {description}
        </p>
      )}
    </fieldset>
  );
}

export default FormRadioGroup;
