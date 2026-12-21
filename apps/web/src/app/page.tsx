import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/icons";
import { MedicineBackground } from "@/components/medicine-drawing";
import { Reveal } from "@/components/reveal";
import {
  card,
  cardTitle,
  eyebrow,
  interactiveCard,
  field,
  link,
  muted,
  page,
  primaryButton,
  secondaryButton,
  shadow,
  title,
} from "@/lib/doctor-theme";
import { DoctorSearch, DoctorSearchLoading } from "./home/doctor-search";
import { ForDoctors } from "./home/for-doctors";

const section = "mx-auto max-w-6xl px-4 sm:px-5";
const sectionTitle = `${title} text-3xl leading-tight`;

const steps = [
  {
    icon: "calendar" as IconName,
    name: "Choisissez un créneau",
    text: "Comparez les médecins par spécialité, ville, langue et premier créneau libre.",
  },
  {
    icon: "check" as IconName,
    name: "Le médecin confirme",
    text: "Vous recevez une notification. Vous pouvez ensuite déplacer ou annuler le rendez-vous.",
  },
  {
    icon: "clock" as IconName,
    name: "Suivez votre tour",
    text: "Une fois au cabinet, voyez votre place dans la file et une estimation de l’attente.",
  },
];

const patientPages = [
  {
    icon: "record" as IconName,
    href: "/patient/record",
    name: "Dossier médical",
    text: "Allergies, vaccins et consultations. Vous choisissez quels médecins le voient.",
  },
  {
    icon: "document" as IconName,
    href: "/patient/documents",
    name: "Documents",
    text: "Vos analyses et ordonnances au même endroit, à partager avec un médecin.",
  },
  {
    icon: "pill" as IconName,
    href: "/patient/treatments",
    name: "Traitements",
    text: "Un rappel pour chaque prise, et une alerte avant la fin de la boîte.",
  },
  {
    icon: "family" as IconName,
    href: "/patient/family",
    name: "Famille",
    text: "Gérez le suivi de vos enfants, ou aidez un proche qui vous donne accès.",
  },
];

/** Example cards beside the title: drawings of the app, hidden from screen readers. */
function HeroPreview() {
  return (
    <div aria-hidden="true" className="relative hidden h-[26rem] lg:block">
      <div
        className={`float absolute top-6 right-0 w-80 rounded-3xl bg-white p-5 text-[#12302D] ${shadow}`}
      >
        <p className="text-sm font-semibold text-[#0F766E]">Prochain rendez-vous</p>
        <div className="mt-3 flex items-center gap-4">
          <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[#0B5750] text-white">
            <span className={`${title} text-2xl leading-none`}>22</span>
          </div>
          <div>
            <p className={`${title} text-xl`}>14:00</p>
            <p className="text-sm text-[#2F524C]">Cardiologie · Confirmé</p>
          </div>
        </div>
        <div className="mt-4 h-2 rounded-full bg-[#E6F5F1]">
          <div className="h-2 w-2/3 rounded-full bg-[#0F766E]" />
        </div>
      </div>
      <div
        className={`float-late absolute top-52 left-0 w-72 rounded-3xl bg-[#FBDCCF] p-5 text-[#5E2412] ${shadow}`}
      >
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span className="relative flex size-2.5">
            <span className="ping absolute inline-flex size-full rounded-full bg-[#C2410C] opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-[#C2410C]" />
          </span>
          Salle d’attente
        </p>
        <p className={`${title} mt-2 text-2xl`}>Vous êtes le prochain</p>
        <p className="mt-1 text-sm">Attente estimée : 10 min</p>
      </div>
      <div
        className={`float absolute right-6 bottom-0 flex w-72 items-center gap-3 rounded-2xl bg-white p-4 text-[#12302D] ${shadow}`}
      >
        <span className="grid size-10 place-items-center rounded-xl bg-[#D8EFEA] text-[#0B5750]">
          <Icon name="pill" className="size-5" />
        </span>
        <div>
          <p className="font-semibold">08:00 · 1 comprimé</p>
          <p className="text-sm text-[#2F524C]">Prise notée</p>
        </div>
        <Icon name="check" className="ml-auto size-5 text-[#0F766E]" />
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className={page}>
      <div className="relative isolate overflow-hidden bg-[#0B5750] bg-[linear-gradient(160deg,#0E6B64_0%,#0B5750_45%,#083F3A_100%)] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="drift absolute -top-40 -left-32 size-[36rem] rounded-full bg-[#2BB5A3]/25 blur-3xl" />
          <div className="drift-slow absolute -right-40 -bottom-48 size-[32rem] rounded-full bg-[#F4A988]/15 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        </div>
        {/* On computers the example cards take this place. */}
        <div className="lg:hidden">
          <MedicineBackground />
        </div>
        <div className={`${section} py-14 sm:py-20 lg:py-24`}>
          <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
            <div>
              <p className="rise inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm font-semibold text-[#D8EFEA] backdrop-blur">
                <Icon name="check" className="size-4" />
                Médecins vérifiés en Tunisie
              </p>
              <h1
                className={`rise mt-5 max-w-3xl ${title} text-4xl leading-[1.05] text-balance [animation-delay:80ms] sm:text-6xl`}
              >
                Du rendez-vous au médicament, tout votre suivi au même endroit.
              </h1>
              <p className="rise mt-5 max-w-2xl text-lg text-[#D8EFEA] [animation-delay:160ms]">
                Trouvez un médecin vérifié en Tunisie. Pas besoin de compte pour
                chercher.
              </p>
            </div>
            <HeroPreview />
          </div>
          <div className="rise mt-10 [animation-delay:240ms] lg:mt-4">
            <Suspense fallback={<DoctorSearchLoading />}>
              <DoctorSearch />
            </Suspense>
          </div>
        </div>
      </div>

      <section aria-labelledby="etapes" className={`${section} py-16 sm:py-24`}>
        <Reveal>
          <p className={eyebrow}>Comment ça marche</p>
          <h2 id="etapes" className={`mt-2 ${sectionTitle}`}>
            Un rendez-vous en trois étapes
          </h2>
        </Reveal>
        <ol className="relative mt-10 grid gap-6 md:grid-cols-3">
          <div
            aria-hidden="true"
            className="absolute top-10 right-[16%] left-[16%] hidden h-px bg-[linear-gradient(90deg,transparent,#9CCFC5,transparent)] md:block"
          />
          {steps.map(({ icon, name, text }, index) => (
            <Reveal as="li" key={name} delay={index * 120} className={`${card} relative`}>
              <div className="flex items-center justify-between">
                <span className="grid size-12 place-items-center rounded-2xl bg-[#0F766E] text-white shadow-[0_8px_18px_-8px_rgb(11_87_80/0.6)]">
                  <Icon name={icon} className="size-6" />
                </span>
                <span aria-hidden="true" className={`${title} text-5xl text-[#DCEBE8]`}>
                  {index + 1}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-bold">{name}</h3>
              <p className={`mt-1 ${muted}`}>{text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="medicaments"
        className="relative overflow-hidden border-y border-[#DCEBE8] bg-[#E6F5F1]"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/60 blur-3xl" />
        <Reveal
          className={`${section} relative grid gap-8 py-16 sm:py-24 lg:grid-cols-[3fr_2fr] lg:gap-12`}
        >
          <div>
            <p className={eyebrow}>Médicaments et pharmacies</p>
            <h2 id="medicaments" className={`mt-2 ${sectionTitle}`}>
              Un médicament introuvable ?
            </h2>
            <p className={`mt-3 max-w-xl text-lg ${muted}`}>
              Voyez s’il est en stock, quelles autres marques ont la même
              molécule, et quelles pharmacies l’ont.
            </p>
            <Form
              action="/medicines"
              role="search"
              aria-label="Médicaments"
              className="mt-6"
            >
              <label htmlFor="medicine" className="font-semibold">
                Nom du médicament ou de la molécule
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  id="medicine"
                  name="q"
                  type="search"
                  maxLength={100}
                  autoComplete="off"
                  className={`${field} min-w-0 flex-1 basis-60`}
                />
                <button className={primaryButton}>
                  Chercher un médicament
                </button>
              </div>
            </Form>
            <p className={`mt-4 ${muted}`}>
              Demandez toujours l’avis d’un médecin ou d’un pharmacien avant de
              changer de marque.
            </p>
          </div>

          <div className={`${card} self-start`}>
            <span className="grid size-12 place-items-center rounded-2xl bg-[#D8EFEA] text-[#0B5750]">
              <Icon name="pharmacy" className="size-6" />
            </span>
            <h3 className={`mt-4 ${cardTitle}`}>Trouver une pharmacie</h3>
            <div className="mt-4 flex flex-col gap-2">
              <Link href="/pharmacies?open=true" className={secondaryButton}>
                Ouvertes maintenant
              </Link>
              <Link href="/pharmacies?duty=true" className={secondaryButton}>
                De garde
              </Link>
            </div>
            <p className="mt-5">
              <Link href="/labs" className={link}>
                Chercher un laboratoire d’analyses
              </Link>
            </p>
          </div>
        </Reveal>
      </section>

      <section aria-labelledby="espace" className={`${section} py-16 sm:py-24`}>
        <Reveal className="max-w-2xl">
          <p className={eyebrow}>Espace patient</p>
          <h2 id="espace" className={`mt-2 ${sectionTitle}`}>
            Votre santé, et celle de vos proches
          </h2>
          <p className={`mt-3 text-lg ${muted}`}>
            Avec un compte patient, vous gardez tout et vous décidez qui y a
            accès.
          </p>
        </Reveal>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {patientPages.map(({ icon, href, name, text }, index) => (
            <Reveal as="li" key={href} delay={index * 90}>
              <Link href={href} className={`${interactiveCard} group h-full`}>
                <span className="grid size-12 place-items-center rounded-2xl bg-[#D8EFEA] text-[#0B5750] transition-colors duration-300 group-hover:bg-[#0F766E] group-hover:text-white">
                  <Icon name={icon} className="size-6" />
                </span>
                <span className="mt-5 flex items-center gap-1 text-lg font-bold text-[#0B5750]">
                  {name}
                  <Icon
                    name="chevron"
                    className="size-4 -rotate-90 transition-transform duration-300 group-hover:translate-x-1"
                  />
                </span>
                <span className={`mt-1 block ${muted}`}>{text}</span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      <ForDoctors />
    </main>
  );
}
