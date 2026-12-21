import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { container, page } from "@/lib/doctor-theme";
import { PatientHome } from "./home/patient-home";

export const metadata: Metadata = { title: "Mon espace | CareLink" };

export default function PatientHomePage() {
  return (
    <RequireAuth roles={["patient"]}>
      <main className={page}>
        <div className={container}>
          <PatientHome />
        </div>
      </main>
    </RequireAuth>
  );
}
