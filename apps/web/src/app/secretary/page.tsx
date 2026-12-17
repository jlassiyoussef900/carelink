import type { Metadata } from "next";
import { Greeting } from "@/components/greeting";
import { RequireAuth } from "@/components/require-auth";
import { container, page } from "@/lib/doctor-theme";
import { FrontDesk } from "./front-desk";

export const metadata: Metadata = { title: "Accueil du cabinet | CareLink" };

export default function SecretaryPage() {
  return (
    <RequireAuth roles={["secretary"]}>
      <main lang="fr" className={page}>
        <div className={container}>
          <Greeting />
          <FrontDesk />
        </div>
      </main>
    </RequireAuth>
  );
}
