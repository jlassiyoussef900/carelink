import type { ReactNode } from "react";
import { PageMotion } from "./motion";

/**
 * A page's title and lead, with a drawn picture beside them on wide screens.
 */
export function PageIntro({
  children,
  art,
}: {
  children: ReactNode;
  art: ReactNode;
}) {
  return (
    <div className="grid items-center gap-6 lg:grid-cols-[1fr_17rem]">
      <div>{children}</div>
      <div data-float className="hidden lg:block">
        {art}
      </div>
      <PageMotion />
    </div>
  );
}
