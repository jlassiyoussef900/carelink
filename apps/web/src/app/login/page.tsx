import type { Metadata } from "next";
import { Suspense } from "react";
import { FormCard, PageMessage } from "@/components/form";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Se connecter | CareLink" };

export default function LoginPage() {
  // LoginForm reads ?next=, which needs a Suspense boundary in this Next.js version.
  return (
    <Suspense fallback={<PageMessage>Chargement…</PageMessage>}>
      <FormCard title="Se connecter">
        <LoginForm />
      </FormCard>
    </Suspense>
  );
}
