import type { LabelHTMLAttributes, ReactNode } from "react";

type Props = LabelHTMLAttributes<HTMLLabelElement> & {
  children: ReactNode;
  required?: boolean;
};

export default function FieldLabel({
  children,
  required = false,
  className = "",
  ...props
}: Props) {
  return (
    <label
      className={`mb-1.5 block text-ui-sm font-semibold leading-4 text-primary-text ${className}`.trim()}
      {...props}
    >
      {children}
      {required ? (
        <span className="ml-0.5 text-red-500" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}
