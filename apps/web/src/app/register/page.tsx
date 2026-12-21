import type { Metadata } from "next";
import { FormCard } from "@/components/form";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Créer un compte | CareLink" };

export default function RegisterPage() {
  return (
    <FormCard title="Créer un compte">
      <RegisterForm />
    </FormCard>
  );
}
