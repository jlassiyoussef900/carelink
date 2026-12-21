import Link from "next/link";
import { title } from "@/lib/doctor-theme";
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
  "inline-flex min-h-11 items-center text-[#C9E3D3] transition-colors duration-200 hover:text-white hover:underline hover:underline-offset-4";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-[#0A3B2C] text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-14 pb-10 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className={`${title} mt-5 max-w-sm text-3xl leading-tight`}>
            Du rendez-vous au médicament,{" "}
            <em className="text-[#8FD3B0]">tout au même endroit.</em>
          </p>
          <Link
            href="/urgence"
            className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#F7DCCB] px-5 font-medium text-[#5E2412] transition-colors duration-200 hover:bg-white"
          >
            <Icon name="phone" className="size-5" />
            Urgence : appelez le 190 (SAMU)
          </Link>
        </div>
        {groups.map(({ title: group, links }) => (
          <nav key={group} aria-label={group}>
            <h2 className="text-sm font-medium tracking-wide text-[#8FD3B0]">
              {group}
            </h2>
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
      <div className="border-t border-white/15">
        <p className="mx-auto max-w-6xl px-4 py-5 text-sm text-[#C9E3D3] sm:px-6">
          CareLink est un projet universitaire. Toutes les personnes, pharmacies
          et données sont inventées. Le site ne remplace pas l’avis d’un
          médecin.{" "}
          <Link
            href="/credits"
            className="underline underline-offset-4 hover:text-white"
          >
            Crédits photos
          </Link>
        </p>
      </div>
    </footer>
  );
}
