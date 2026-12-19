import { Suspense } from "react";
import { StaffNav } from "@/components/staff-nav";

export default function DoctorLayout({ children }: LayoutProps<"/doctor">) {
  return (
    <>
      {/* The menu reads the address: on a page with an id in it (a note),
          Next.js needs it inside <Suspense>. */}
      <Suspense>
        <StaffNav />
      </Suspense>
      {children}
    </>
  );
}
