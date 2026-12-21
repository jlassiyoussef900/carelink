import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { MedicineSpecimen } from "@/components/medicine-specimen";
import { PageMotion } from "@/components/motion";
import { Reveal } from "@/components/reveal";
import { TilePattern } from "@/components/tile-pattern";
import { field, muted, page, title } from "@/lib/doctor-theme";
import { DoctorSearch, DoctorSearchLoading } from "./home/doctor-search";
import { ForDoctors } from "./home/for-doctors";
import { LiveDemo } from "./home/live-demo";

const section = "mx-auto max-w-6xl px-4 sm:px-6";
const sectionTitle = `${title} text-4xl leading-[1.05] sm:text-5xl`;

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

const specimens = [
  { form: "comprimé", name: "Comprimés" },
  { form: "gélule", name: "Gélules" },
  { form: "spray", name: "Sprays" },
];

const lightButton =
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 font-medium text-[#0A3B2C] transition-[background-color,transform] duration-200 hover:bg-[#D9EBDF] motion-safe:active:scale-[0.97]";
const ghostButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/40 px-5 font-medium text-white transition-colors duration-200 hover:border-white hover:bg-white/10";

export default function Home() {
  return (
    <main className={page}>
      {/* First view: the promise, the app at work, and the search. */}
      <div className="relative isolate overflow-hidden bg-[#0A3B2C] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 overflow-hidden"
        >
          <TilePattern id="tiles-hero" className="tiles-move" />
          <div className="absolute inset-0 bg-[linear-gradient(100deg,#0A3B2C_35%,transparent)]" />
        </div>
        <div className={`${section} pt-14 pb-10 sm:pt-20 lg:pt-24`}>
          <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <h1
                className={`line-up ${title} text-[2.6rem] leading-[1] sm:text-6xl lg:text-[4.6rem]`}
              >
                <span>
                  <span>Du rendez-vous</span>
                </span>{" "}
                <span>
                  <span>
                    au <em className="text-[#8FD3B0]">médicament,</em>
                  </span>
                </span>{" "}
                <span>
                  <span>tout au même endroit.</span>
                </span>
              </h1>
              <p className="rise mt-6 max-w-xl text-lg text-[#C9E3D3] [animation-delay:300ms]">
                Trouvez un médecin vérifié en Tunisie, suivez votre tour en
                salle d’attente, et trouvez vos médicaments. Pas besoin de
                compte pour chercher.
              </p>
            </div>
            <div className="rise [animation-delay:400ms]">
              <LiveDemo />
            </div>
          </div>
          <div className="rise mt-12 [animation-delay:500ms]">
            <Suspense fallback={<DoctorSearchLoading />}>
              <DoctorSearch />
            </Suspense>
          </div>
        </div>
      </div>

      <section
        aria-labelledby="etapes"
        className={`${section} grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.6fr]`}
      >
        <Reveal>
          <h2 id="etapes" data-split className={sectionTitle}>
            Un rendez-vous en <em>trois étapes</em>
          </h2>
          <p className={`mt-4 max-w-sm text-lg ${muted}`}>
            Le médecin confirme chaque demande : votre créneau est réservé pour
            de bon.
          </p>
        </Reveal>
        <div data-steps className="relative">
          <span
            aria-hidden="true"
            data-steps-line
            className="absolute top-0 -left-5 hidden h-full w-0.5 origin-top bg-[#0B6E4F] sm:block"
          />
          <ol className="border-t border-[#0F1E1B]">
            {steps.map(({ name, text }, index) => (
              <Reveal
                as="li"
                key={name}
                delay={index * 110}
                className="grid gap-x-8 gap-y-1 border-b border-[#E3E1D9] py-7 sm:grid-cols-[5rem_1fr]"
              >
                <span
                  aria-hidden="true"
                  data-step-number
                  className={`${title} inline-block text-5xl leading-none text-[#0B6E4F]`}
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className={`${title} text-3xl`}>{name}</h3>
                  <p className={`mt-1 max-w-md ${muted}`}>{text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section
        aria-labelledby="medicaments"
        className="relative isolate overflow-hidden bg-[#0A3B2C] text-white"
      >
        <TilePattern
          id="tiles-medicines"
          className="-z-10"
          color="rgb(255 255 255 / 0.05)"
        />
        <div
          className={`${section} grid items-center gap-12 py-20 sm:py-28 lg:grid-cols-[1.1fr_1fr]`}
        >
          <Reveal>
            <h2 id="medicaments" data-split className={sectionTitle}>
              Un médicament <em className="text-[#8FD3B0]">introuvable ?</em>
            </h2>
            <p className="mt-4 max-w-xl text-lg text-[#C9E3D3]">
              Voyez s’il est en stock, quelles autres marques ont la même
              molécule, et quelles pharmacies l’ont.
            </p>
            <Form
              action="/medicines"
              role="search"
              aria-label="Médicaments"
              className="mt-8"
            >
              <label htmlFor="medicine" className="font-medium">
                Nom du médicament ou de la molécule
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  id="medicine"
                  name="q"
                  type="search"
                  maxLength={100}
                  autoComplete="off"
                  className={`${field} min-w-0 flex-1 basis-60 border-white text-[#0F1E1B]`}
                />
                <button className={lightButton}>Chercher un médicament</button>
              </div>
            </Form>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/pharmacies?open=true" className={ghostButton}>
                Pharmacies ouvertes maintenant
              </Link>
              <Link href="/pharmacies?duty=true" className={ghostButton}>
                De garde
              </Link>
            </div>
            <p className="mt-6 text-sm text-[#C9E3D3]">
              Demandez toujours l’avis d’un médecin ou d’un pharmacien avant de
              changer de marque.
            </p>
          </Reveal>
          <ul data-specimens className="grid grid-cols-3 gap-3 sm:gap-5">
            {specimens.map(({ form, name }, index) => (
              <Reveal
                as="li"
                key={form}
                delay={index * 120}
                className={index === 1 ? "lg:translate-y-10" : ""}
              >
                <MedicineSpecimen
                  form={form}
                  className="aspect-square size-auto w-full rounded-3xl"
                />
                <p className="mt-3 text-center text-sm text-[#C9E3D3]">
                  {name}
                </p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section
        aria-labelledby="espace"
        className={`${section} grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.6fr]`}
      >
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="espace" data-split className={sectionTitle}>
            Votre santé, <em>et celle de vos proches</em>
          </h2>
          <p className={`mt-4 max-w-sm text-lg ${muted}`}>
            Avec un compte patient, vous gardez tout et vous décidez qui y a
            accès.
          </p>
          <p className="mt-6">
            <Link
              href="/register"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0F1E1B] px-6 font-medium text-white transition-colors duration-200 hover:bg-[#0B6E4F]"
            >
              Créer un compte patient
              <Icon name="chevron" className="size-4 -rotate-90" />
            </Link>
          </p>
        </Reveal>
        <ul className="border-t border-[#0F1E1B]">
          {patientPages.map(({ href, name, text }, index) => (
            <Reveal as="li" key={href} delay={index * 90}>
              <Link
                href={href}
                className="group grid gap-1 border-b border-[#E3E1D9] py-6 transition-colors duration-300 hover:bg-white sm:grid-cols-[13rem_1fr_auto] sm:items-center sm:gap-6 sm:px-3"
              >
                <span className={`${title} text-3xl text-[#08513A]`}>
                  {name}
                </span>
                <span className={muted}>{text}</span>
                <Icon
                  name="chevron"
                  className="hidden size-6 -rotate-90 text-[#0B6E4F] transition-transform duration-300 group-hover:translate-x-1.5 sm:block"
                />
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      <ForDoctors />
      <PageMotion />
    </main>
  );
}
