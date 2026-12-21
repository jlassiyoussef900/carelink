import type { Metadata } from "next";
import { Motion } from "@/components/motion";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SkipLink } from "@/components/skip-link";
import { AuthProvider } from "@/lib/auth-context";
import { theme } from "@/lib/doctor-theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareLink",
  description:
    "Trouvez un médecin vérifié en Tunisie et prenez rendez-vous en ligne.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className={`${theme} flex min-h-full flex-col bg-[#F6F5F1]`}>
        <AuthProvider>
          <SkipLink />
          <SiteHeader />
          <div id="contenu" className="flex flex-1 flex-col">
            {children}
          </div>
          <SiteFooter />
          <Motion />
        </AuthProvider>
      </body>
    </html>
  );
}
