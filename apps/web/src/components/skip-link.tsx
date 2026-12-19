"use client";

/** Shown when it has the focus: jumps over the menus to the page itself. */
export function SkipLink() {
  return (
    <a
      href="#contenu"
      onClick={(event) => {
        const main = document.querySelector("main");
        if (!main) return;
        event.preventDefault();
        main.tabIndex = -1;
        main.focus();
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[14px] focus:bg-white focus:px-5 focus:py-3 focus:font-semibold"
    >
      Aller au contenu
    </a>
  );
}
