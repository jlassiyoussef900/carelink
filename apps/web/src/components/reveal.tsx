"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Shows a block with a short rise when it scrolls into view. The server sends it
 * visible: only a block still below the screen once the page runs is hidden and
 * then revealed, so nothing stays hidden without JavaScript, and nothing moves
 * for people who reduce motion (see globals.css).
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "section";
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"shown" | "waiting" | undefined>();

  useEffect(() => {
    const element = ref.current;
    if (!element || !("IntersectionObserver" in window)) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    setState("waiting");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState("shown");
        observer.disconnect();
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as never}
      data-reveal={state}
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as never) : undefined}
      className={className}
    >
      {children}
    </Tag>
  );
}
