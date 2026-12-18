import type { Metadata } from "next";
import { muted, pageTitle } from "@/lib/doctor-theme";
import { Scanner } from "./scanner";

export const metadata: Metadata = {
  title: "Scanner une ordonnance | CareLink",
};

export default function ScanPage() {
  return (
    <>
      <h1 className={pageTitle}>Scannez votre ordonnance</h1>
      <p className={`mt-3 max-w-2xl text-lg ${muted}`}>
        L’IA lit les médicaments sur la photo, vous vérifiez, et vous voyez
        lesquels sont disponibles.
      </p>
      <Scanner />
    </>
  );
}
