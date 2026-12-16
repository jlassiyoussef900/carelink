import type { Metadata } from "next";
import { ProfileEditor } from "./profile-editor";

export const metadata: Metadata = { title: "Mon profil | CareLink" };

export default function DoctorProfilePage() {
  return (
    <main lang="fr" className="flex-1 bg-white text-slate-900">
      <div className="mx-auto max-w-2xl px-5 py-12">
        <h1 className="text-3xl font-semibold tracking-tight">Mon profil</h1>
        <ProfileEditor />
      </div>
    </main>
  );
}
