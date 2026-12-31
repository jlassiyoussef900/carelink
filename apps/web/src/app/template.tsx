import type { ReactNode } from "react";

/** A new page rises in a little: Next.js mounts a template on every navigation. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-in flex flex-1 flex-col">{children}</div>;
}
