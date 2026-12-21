import type { InputHTMLAttributes, ReactNode } from "react";
import {
  badNotice,
  card,
  field,
  page,
  pageTitle,
  primaryButton,
} from "@/lib/doctor-theme";

export function FormCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className={`${page} flex items-center justify-center px-4 py-12`}>
      <div className={`w-full max-w-md ${card}`}>
        <h1 className={`mb-6 ${pageTitle}`}>{title}</h1>
        {children}
      </div>
    </main>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  error?: string;
};

export function Field({ label, name, error, ...input }: FieldProps) {
  const errorId = `${name}-error`;
  return (
    <div className="mb-4">
      <label htmlFor={name} className="mb-1 block font-semibold">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`w-full ${field} aria-[invalid]:border-red-800`}
        {...input}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

export function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className={`mb-4 ${badNotice}`}>
      {message}
    </div>
  );
}

/** Not `disabled` while busy: the keyboard focus would be lost. */
export function SubmitButton({
  busy,
  busyText,
  children,
}: {
  busy: boolean;
  busyText: string;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      aria-disabled={busy}
      className={`w-full ${primaryButton}`}
    >
      {busy ? busyText : children}
    </button>
  );
}

export function PageMessage({ children }: { children: ReactNode }) {
  return (
    <main className={`${page} flex items-center justify-center p-8`}>
      <p role="status">{children}</p>
    </main>
  );
}
