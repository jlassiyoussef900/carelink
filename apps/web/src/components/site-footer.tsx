import Link from "next/link";
import { muted } from "@/lib/doctor-theme";
import { Icon } from "./icons";
import { Logo } from "./logo";

const groups = [
  {
    title: "Chercher",
    links: [
      { href: "/doctors", text: "Un médecin" },
      { href: "/medicines", text: "Un médicament" },
      { href: "/pharmacies", text: "Une pharmacie" },
      { href: "/labs", text: "Un laboratoire" },
    ],
  },
  {
    title: "Pratique",
    links: [
      { href: "/pharmacies?duty=true", text: "Pharmacies de garde" },
      { href: "/pharmacies?open=true", text: "Ouvertes maintenant" },
      { href: "/urgence", text: "Numéros d’urgence" },
    ],
  },
];

const footerLink =
  "inline-flex min-h-11 items-center text-[#2F524C] transition-colors duration-200 hover:text-[#0B5750] hover:underline hover:underline-offset-4";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#DCEBE8] bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-5 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className={`mt-3 max-w-sm ${muted}`}>
            Du rendez-vous au médicament, tout votre suivi au même endroit.
          </p>
          <Link
            href="/urgence"
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-[14px] bg-[#FBDCCF] px-4 font-semibold text-[#5E2412] transition-colors duration-200 hover:bg-[#F8CBB8]"
          >
            <Icon name="phone" className="size-5" />
            Urgence : appelez le 190 (SAMU)
          </Link>
        </div>
        {groups.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="font-semibold">{title}</h2>
            <ul className="mt-2">
              {links.map(({ href, text }) => (
                <li key={href}>
                  <Link href={href} className={footerLink}>
                    {text}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-[#DCEBE8]">
        <p
          className={`mx-auto max-w-6xl px-4 py-5 text-sm sm:px-5 ${muted}`}
        >
          CareLink est un projet universitaire. Toutes les personnes, pharmacies
          et données sont inventées. Le site ne remplace pas l’avis d’un
          médecin.
        </p>
      </div>
    </footer>
  );
}
