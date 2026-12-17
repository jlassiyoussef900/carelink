import { StaffNav } from "@/components/staff-nav";

export default function DoctorLayout({ children }: LayoutProps<"/doctor">) {
  return (
    <>
      <StaffNav />
      {children}
    </>
  );
}
