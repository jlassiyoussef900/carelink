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
