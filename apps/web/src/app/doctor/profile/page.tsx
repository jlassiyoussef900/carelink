import type { Metadata } from "next";
import { narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { ProfileEditor } from "./profile-editor";

export const metadata: Metadata = { title: "Mon profil | CareLink" };

export default function DoctorProfilePage() {
  return (
    <main lang="fr" className={page}>
      <div className={narrowContainer}>
        <h1 className={pageTitle}>Mon profil</h1>
        <ProfileEditor />
      </div>
    </main>
  );
}
