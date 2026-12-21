"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

/** A link or a button inside a menu, and the box of a menu on computers. */
export const panelItem =
  "flex min-h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left font-semibold hover:bg-[#E8F1EA] aria-[current=page]:bg-[#E8F1EA] aria-[current=page]:text-[#08513A]";
export const dropdown =
  "absolute right-0 top-full z-20 mt-2 w-64 rounded-3xl border border-[#E3E1D9] bg-white p-2 text-[#0F1E1B] shadow-[0_12px_32px_rgb(15_30_27/0.14)]";

/**
 * A button that shows and hides a part of the menu. It closes with Escape, a
 * click elsewhere, a link inside, or when the keyboard leaves it.
 */
export function Disclosure({
  label,
  className,
  buttonClass,
  panelClass,
  children,
}: {
  label: (open: boolean) => ReactNode;
  className: string;
  buttonClass: string;
  panelClass: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  /** The panel disappears: keep the keyboard on the button. */
  function close() {
    button.current?.focus();
    setOpen(false);
  }

  return (
    <div
      ref={root}
      className={className}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key === "Escape" && open) close();
      }}
      onBlur={(event: FocusEvent) => {
        const next = event.relatedTarget;
        if (next && !root.current?.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
        className={buttonClass}
      >
        {label(open)}
      </button>
      {open && (
        <div
          id={panelId}
          className={panelClass}
          onClick={(event: MouseEvent) => {
            if ((event.target as Element).closest("a")) close();
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
