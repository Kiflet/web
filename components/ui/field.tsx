import { CircleAlert } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cx } from "@/lib/cx";

interface FieldProps {
  name: string;
  label: string;
  hint?: string;
  // What the server refused, in its words.
  error?: string;
  className?: string;
}

function Field({
  id,
  label,
  hint,
  error,
  className,
  children,
}: Omit<FieldProps, "name"> & { id: string; children: ReactNode }) {
  return (
    <div className={cx("field", className)}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p id={`${id}-error`} className="field-error">
          <CircleAlert aria-hidden />
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  );
}

function describe(id: string, { hint, error }: Pick<FieldProps, "hint" | "error">) {
  const described = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean);
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": described.join(" ") || undefined,
  };
}

export function TextField({
  label,
  hint,
  error,
  className,
  code,
  ...props
}: FieldProps & ComponentProps<"input"> & { code?: boolean }) {
  const id = props.id ?? props.name;
  return (
    <Field {...{ id, label, hint, error, className }}>
      <input
        type="text"
        className={cx("input", code && "input-code")}
        {...(code && { inputMode: "numeric", autoComplete: "one-time-code" })}
        {...props}
        {...describe(id, { hint, error })}
      />
    </Field>
  );
}

export function TextArea({
  label,
  hint,
  error,
  className,
  ...props
}: FieldProps & ComponentProps<"textarea">) {
  const id = props.id ?? props.name;
  return (
    <Field {...{ id, label, hint, error, className }}>
      <textarea className="input" {...props} {...describe(id, { hint, error })} />
    </Field>
  );
}

export function Select({
  label,
  hint,
  error,
  className,
  children,
  ...props
}: FieldProps & ComponentProps<"select">) {
  const id = props.id ?? props.name;
  return (
    <Field {...{ id, label, hint, error, className }}>
      <select className="input" {...props} {...describe(id, { hint, error })}>
        {children}
      </select>
    </Field>
  );
}

// A checkbox, or one of several radio buttons with the same name.
export function Check({
  label,
  hint,
  type = "checkbox",
  ...props
}: Omit<ComponentProps<"input">, "type"> & {
  name: string;
  label: string;
  hint?: string;
  type?: "checkbox" | "radio";
}) {
  const id = props.id ?? [props.name, props.value].filter(Boolean).join("-");
  return (
    <div className="check">
      <input
        type={type}
        {...props}
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      <div>
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-mute">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
