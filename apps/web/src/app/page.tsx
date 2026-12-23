import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { MedicineBackground } from "@/components/medicine-drawing";
import {
  card,
  cardTitle,
  field,
  link,
  muted,
  page,
  primaryButton,
  secondaryButton,
  title,
} from "@/lib/doctor-theme";
import { DoctorSearch, DoctorSearchLoading } from "./home/doctor-search";
import { ForDoctors } from "./home/for-doctors";

const section = "mx-auto max-w-6xl px-4 sm:px-5";
const sectionTitle = `${title} text-3xl leading-tight`;

const steps = [
  {
    name: "Choisissez un créneau",
    text: "Comparez les médecins par spécialité, ville, langue et premier créneau libre.",
  },
  {
    name: "Le médecin confirme",
    text: "Vous recevez une notification. Vous pouvez ensuite déplacer ou annuler le rendez-vous.",
  },
  {
    name: "Suivez votre tour",
    text: "Une fois au cabinet, voyez votre place dans la file et une estimation de l’attente.",
  },
];

const patientPages = [
  {
    href: "/patient/record",
    name: "Dossier médical",
    text: "Allergies, vaccins et consultations. Vous choisissez quels médecins le voient.",
  },
  {
    href: "/patient/documents",
    name: "Documents",
    text: "Vos analyses et ordonnances au même endroit, à partager avec un médecin.",
  },
  {
    href: "/patient/treatments",
    name: "Traitements",
    text: "Un rappel pour chaque prise, et une alerte avant la fin de la boîte.",
  },
  {
    href: "/patient/family",
    name: "Famille",
    text: "Gérez le suivi de vos enfants, ou aidez un proche qui vous donne accès.",
  },
];

export default function Home() {
  return (
    <main className={page}>
      <div className="relative isolate bg-[#0B5750] text-white">
        <MedicineBackground />
        <div className={`${section} py-12 sm:py-20`}>
          <h1
            className={`max-w-3xl ${title} text-4xl leading-[1.1] text-balance sm:text-6xl`}
          >
            Du rendez-vous au médicament, tout votre suivi au même endroit.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-[#D8EFEA]">
            Trouvez un médecin vérifié en Tunisie. Pas besoin de compte pour
            chercher.
          </p>
          <div className="mt-8">
            <Suspense fallback={<DoctorSearchLoading />}>
              <DoctorSearch />
            </Suspense>
          </div>
        </div>
      </div>

      <section
        aria-labelledby="etapes"
        className={`${section} py-14 sm:py-20`}
      >
        <h2 id="etapes" className={sectionTitle}>
          Un rendez-vous en trois étapes
        </h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map(({ name, text }, index) => (
            <li key={name} className="border-t-2 border-[#0F766E] pt-4">
              <p
                aria-hidden="true"
                className={`${title} text-4xl text-[#0F766E]`}
              >
                {index + 1}
              </p>
              <h3 className="mt-2 text-lg font-bold">{name}</h3>
              <p className={`mt-1 ${muted}`}>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="medicaments"
        className="border-y border-[#DCEBE8] bg-[#E6F5F1]"
      >
        <div
          className={`${section} grid gap-8 py-14 sm:py-20 lg:grid-cols-[3fr_2fr] lg:gap-12`}
        >
          <div>
            <h2 id="medicaments" className={sectionTitle}>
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
            <h3 className={cardTitle}>Trouver une pharmacie</h3>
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
            <p className="mt-3">
              <Link href="/clinics" className={link}>
                Chercher une clinique ou un hôpital
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="espace"
        className={`${section} grid gap-8 py-14 sm:py-20 lg:grid-cols-[2fr_3fr] lg:gap-12`}
      >
        <div>
          <h2 id="espace" className={sectionTitle}>
            Votre santé, et celle de vos proches
          </h2>
          <p className={`mt-3 text-lg ${muted}`}>
            Avec un compte patient, vous gardez tout et vous décidez qui y a
            accès.
          </p>
        </div>
        <ul className="divide-y divide-[#DCEBE8] border-y border-[#DCEBE8]">
          {patientPages.map(({ href, name, text }) => (
            <li
              key={href}
              className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr] sm:gap-4"
            >
              <Link href={href} className={`${link} justify-self-start`}>
                {name}
              </Link>
              <p className={muted}>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <ForDoctors />
    </main>
  );
}
