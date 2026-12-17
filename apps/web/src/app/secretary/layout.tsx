import { StaffNav } from "@/components/staff-nav";

export default function SecretaryLayout({
  children,
}: LayoutProps<"/secretary">) {
  return (
    <>
      <StaffNav />
      {children}
    </>
  );
}
