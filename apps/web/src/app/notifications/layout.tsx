import { StaffNav } from "@/components/staff-nav";

export default function NotificationsLayout({
  children,
}: LayoutProps<"/notifications">) {
  return (
    <>
      <StaffNav />
      {children}
    </>
  );
}
