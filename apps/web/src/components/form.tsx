import type { InputHTMLAttributes, ReactNode } from "react";
import { DoorArt } from "./illustrations";
import { LogoMark } from "./logo";
import { TilePattern } from "./tile-pattern";
import {
  badNotice,
  field,
  page,
  pageTitle,
  primaryButton,
  title,
} from "@/lib/doctor-theme";

/** The pages of the account: the form beside a green faience panel. */
export function FormCard({
  title: heading,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main
      className={`${page} grid min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[1fr_1.1fr]`}
    >
      <div
        aria-hidden="true"
        className="relative isolate hidden overflow-hidden bg-[#0A3B2C] p-12 text-white lg:flex lg:flex-col lg:justify-between"
      >
        <TilePattern id="tiles-account" className="tiles-move -z-10" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#0A3B2C_10%,transparent_70%)]" />
        <LogoMark className="size-14" />
        <DoorArt className="art-sway mx-auto w-full max-w-xs" />
        <div>
          <p className={`${title} max-w-md text-5xl leading-[1.05]`}>
            Votre suivi médical,{" "}
            <em className="text-[#8FD3B0]">entre vos mains.</em>
          </p>
          <p className="mt-4 max-w-sm text-[#C9E3D3]">
            Rendez-vous, traitements, documents et salle d’attente, au même
            endroit.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <h1 className={`mb-8 ${pageTitle}`}>{heading}</h1>
          {children}
        </div>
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
    <main
      className={`${page} flex flex-col items-center justify-center gap-4 p-8`}
    >
      <LogoMark className="turn size-10" />
      <p role="status" className="text-[#4A5753]">
        {children}
      </p>
    </main>
  );
}
