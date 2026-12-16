import { DoctorNav } from "./doctor-nav";

export default function DoctorLayout({ children }: LayoutProps<"/doctor">) {
  return (
    <>
      <DoctorNav />
      {children}
    </>
  );
}
