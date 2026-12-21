import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { PageMotion } from "@/components/motion";
import { Reveal } from "@/components/reveal";
import { field, muted, page, title } from "@/lib/doctor-theme";
import { type Photo, photos } from "@/lib/photos";
import { DoctorSearch, DoctorSearchLoading } from "./home/doctor-search";
import { ForDoctors } from "./home/for-doctors";
import { LiveDemo } from "./home/live-demo";
import { StepsShowcase } from "./home/steps-showcase";

const section = "mx-auto max-w-6xl px-4 sm:px-6";
const sectionTitle = `${title} text-4xl leading-[1.02] sm:text-6xl`;

const lightButton =
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 font-medium text-[#0A3B2C] transition-[background-color,transform] duration-200 hover:bg-[#D9EBDF] motion-safe:active:scale-[0.97]";
const ghostButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-5 font-medium text-white backdrop-blur-sm transition-colors duration-200 hover:border-white hover:bg-white/10";

/** A photo tile of the mosaic: the photo, a shade, the words and an arrow. */
function Tile({
  href,
  name,
  text,
  photo,
  className = "",
  big = false,
}: {
  href: string;
  name: string;
  text: string;
  photo: Photo;
  className?: string;
  big?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group relative isolate flex min-h-64 flex-col justify-end overflow-hidden rounded-[28px] p-6 text-white sm:p-7 ${className}`}
    >
      <Image
        src={photo.src}
        alt=""
        fill
        sizes={
          big
            ? "(min-width: 1024px) 560px, 100vw"
            : "(min-width: 1024px) 280px, 100vw"
        }
        placeholder="blur"
        className="-z-10 object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
      />
      <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[#06261C]/90 via-[#06261C]/30 to-transparent" />
      <span
        className={`${title} ${big ? "text-4xl sm:text-5xl" : "text-3xl"} leading-tight`}
      >
        {name}
      </span>
      <span className="mt-2 max-w-sm text-[#E3EEE6]">{text}</span>
      <span
        aria-hidden="true"
        className="absolute top-5 right-5 grid size-11 place-items-center rounded-full bg-white/90 text-[#0A3B2C] transition-transform duration-300 group-hover:-rotate-45"
      >
        <Icon name="chevron" className="size-5 -rotate-90" />
      </span>
    </Link>
  );
}

const tunisia = [
  {
    name: "En français",
    text: "Toute l’application, avec les dates et les montants en dinars comme ici.",
  },
  {
    name: "Pharmacies de garde",
    text: "Celles de votre ville, ce soir et cette nuit, avec leur numéro.",
  },
  {
    name: "190 · 198 · 197",
    text: "Les numéros d’urgence à un geste, sur chaque page.",
  },
  {
    name: "Suivi CNAM",
    text: "Vos dépenses de santé et ce qui reste à envoyer, notés par vous.",
  },
];

const patientPages = [
  {
    href: "/patient/record",
    name: "Dossier médical",
    text: "Allergies, vaccins et consultations. Vous choisissez quels médecins le voient.",
    icon: "record",
  },
  {
    href: "/patient/documents",
    name: "Documents",
    text: "Vos analyses et ordonnances au même endroit, à partager avec un médecin.",
    icon: "document",
  },
  {
    href: "/patient/treatments",
    name: "Traitements",
    text: "Un rappel pour chaque prise, et une alerte avant la fin de la boîte.",
    icon: "pill",
  },
  {
    href: "/patient/family",
    name: "Famille",
    text: "Gérez le suivi de vos enfants, ou aidez un proche qui vous donne accès.",
    icon: "family",
  },
] as const;

export default function Home() {
  return (
    <main className={page}>
      {/* First view: Sidi Bou Saïd under the glass header, the promise, the app at work. */}
      <section className="relative isolate -mt-[4.5rem] flex sm:-mt-[4.75rem] min-h-[100svh] flex-col justify-end overflow-hidden pt-32 text-white">
        <div data-hero-photo className="absolute inset-0 -z-10">
          <Image
            src={photos.sidiBouSaid.src}
            alt=""
            fill
            priority
            sizes="100vw"
            placeholder="blur"
            className="object-cover"
          />
        </div>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgb(6_38_28/0.92)_10%,rgb(6_38_28/0.55)_55%,rgb(6_38_28/0.15))]" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-56 bg-gradient-to-t from-[#06261C] to-transparent" />

        <div className={`${section} w-full pb-14`}>
          <div className="grid items-end gap-12 lg:grid-cols-[1.25fr_1fr]">
            <div>
              <h1
                className={`line-up ${title} text-[2.9rem] leading-[0.98] sm:text-7xl lg:text-[5.4rem]`}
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
              <p className="rise mt-6 max-w-xl text-lg text-[#E3EEE6] sm:text-xl [animation-delay:300ms]">
                Trouvez un médecin vérifié en Tunisie, suivez votre tour en
                salle d’attente, et trouvez vos médicaments.
              </p>
            </div>
            <div className="rise hidden lg:block [animation-delay:450ms]">
              <LiveDemo />
            </div>
          </div>
          <div className="rise mt-10 [animation-delay:550ms]">
            <Suspense fallback={<DoctorSearchLoading />}>
              <DoctorSearch />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Everything CareLink does, as a mosaic of photos. */}
      <section
        aria-labelledby="parcours"
        className={`${section} py-20 sm:py-28`}
      >
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="parcours" data-split className={`${sectionTitle} max-w-2xl`}>
            Tout votre parcours de soins, <em>réuni</em>
          </h2>
          <p className={`max-w-sm text-lg ${muted}`}>
            Du premier rendez-vous à la boîte de médicaments, sans changer
            d’application.
          </p>
        </div>
        <div className="mt-12 grid auto-rows-[17rem] gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Reveal className="sm:col-span-2 lg:row-span-2">
            <Tile
              big
              href="/doctors"
              name="Trouver un médecin"
              text="Des médecins vérifiés, leur prochain créneau libre, les langues parlées."
              photo={photos.consultation}
              className="h-full"
            />
          </Reveal>
          <Reveal delay={80} className="sm:col-span-2">
            <Tile
              href="/medicines"
              name="Médicaments"
              text="Le stock, et les autres marques avec la même molécule."
              photo={photos.medicines}
              className="h-full"
            />
          </Reveal>
          <Reveal delay={160}>
            <Tile
              href="/pharmacies?duty=true"
              name="Pharmacies"
              text="Ouvertes maintenant ou de garde."
              photo={photos.pharmacistShelves}
              className="h-full"
            />
          </Reveal>
          <Reveal delay={240}>
            <Tile
              href="/labs"
              name="Laboratoires"
              text="Analyses, prix et délais."
              photo={photos.labTubes}
              className="h-full"
            />
          </Reveal>
          <Reveal delay={120} className="sm:col-span-2">
            <Tile
              href="/patient/family"
              name="Toute la famille"
              text="Le suivi de vos enfants, et l’aide à un parent qui vous donne accès."
              photo={photos.hands}
              className="h-full"
            />
          </Reveal>
          <Reveal delay={200} className="sm:col-span-2">
            <Link
              href="/urgence"
              className="group flex h-full flex-col justify-between rounded-[28px] bg-[#F7DCCB] p-7 text-[#5E2412] transition-colors duration-300 hover:bg-[#F3CDB7]"
            >
              <span className="flex items-center gap-2 font-medium">
                <Icon name="phone" className="size-5" />
                Urgence
              </span>
              <span>
                <span
                  className={`${title} block text-7xl leading-none sm:text-8xl`}
                >
                  190
                </span>
                <span className="mt-2 block max-w-sm">
                  Le SAMU, jour et nuit. CareLink ne remplace pas les urgences :
                  voyez les signes qui doivent faire appeler.
                </span>
              </span>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* How booking works, with a photo that follows the steps. */}
      <section
        aria-labelledby="etapes"
        className="bg-[#ECEBE6]/60 py-20 sm:py-28"
      >
        <div className={section}>
          <h2 id="etapes" data-split className={`${sectionTitle} max-w-3xl`}>
            Un rendez-vous en <em>trois étapes</em>
          </h2>
          <div className="mt-12">
            <StepsShowcase />
          </div>
        </div>
      </section>

      {/* Made for Tunisia: a gallery of the country, and what that changes. */}
      <section
        aria-labelledby="tunisie"
        className={`${section} py-20 sm:py-28`}
      >
        <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:items-center">
          <div>
            <h2 id="tunisie" data-split className={sectionTitle}>
              Pensé pour <em>la Tunisie</em>
            </h2>
            <p className={`mt-4 max-w-md text-lg ${muted}`}>
              Pas une application traduite : les pharmacies de garde, les
              numéros d’urgence et la CNAM font partie du parcours.
            </p>
            <dl className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {tunisia.map(({ name, text }) => (
                <div key={name} className="border-t border-[#0F1E1B] pt-4">
                  <dt className={`${title} text-2xl`}>{name}</dt>
                  <dd className={`mt-1 ${muted}`}>{text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div
            aria-hidden="true"
            className="grid h-[34rem] grid-cols-6 grid-rows-6 gap-3 sm:h-[40rem]"
          >
            {[
              [photos.medinaDoor, "col-span-3 row-span-4", 0.6],
              [photos.blueStreet, "col-span-3 row-span-3", 1],
              [photos.faience, "col-span-3 row-span-3", 1.4],
              [photos.medinaLane, "col-span-3 row-span-2", 0.8],
            ].map(([photo, place, speed]) => (
              <div
                key={(photo as Photo).alt}
                data-speed={speed as number}
                className={`relative overflow-hidden rounded-[24px] ${place as string}`}
              >
                <Image
                  src={(photo as Photo).src}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 320px, 50vw"
                  placeholder="blur"
                  className="scale-110 object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Medicines: the pharmacist, a real stock card, and the search. */}
      <section
        aria-labelledby="medicaments"
        className="relative isolate overflow-hidden bg-[#0A3B2C] text-white"
      >
        <div
          className={`${section} grid items-center gap-14 py-20 sm:py-28 lg:grid-cols-2`}
        >
          <div className="relative">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[32px]">
              <Image
                src={photos.pharmacistAdvice.src}
                alt={photos.pharmacistAdvice.alt}
                fill
                sizes="(min-width: 1024px) 560px, 100vw"
                placeholder="blur"
                className="object-cover"
              />
            </div>
            <div
              aria-hidden="true"
              data-float
              className="absolute -right-2 bottom-8 w-72 rounded-3xl bg-white p-5 text-[#0F1E1B] shadow-[0_30px_60px_-15px_rgb(0_0_0/0.5)] sm:-right-8"
            >
              <p className="flex items-center justify-between text-sm">
                <span className={`${title} text-xl`}>Gastrofict 20 mg</span>
                <span className="rounded-full bg-[#FBE3DD] px-2.5 py-1 font-medium text-[#8A1F11]">
                  En rupture
                </span>
              </p>
              <p className={`mt-3 text-sm ${muted}`}>
                Même molécule, même dosage
              </p>
              <p className="mt-2 flex items-center justify-between rounded-2xl bg-[#E8F1EA] p-3 text-sm">
                <span className="font-medium">Omedemo 20 mg</span>
                <span className="font-medium text-[#08513A]">Disponible</span>
              </p>
            </div>
          </div>
          <div>
            <h2 id="medicaments" data-split className={sectionTitle}>
              Un médicament <em className="text-[#8FD3B0]">introuvable ?</em>
            </h2>
            <p className="mt-5 max-w-xl text-lg text-[#C9E3D3]">
              Voyez s’il est en stock, quelles autres marques ont la même
              molécule, et quelles pharmacies l’ont. Et s’il manque partout,
              CareLink vous prévient quand il revient.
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
                <button className={lightButton}>Chercher</button>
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
          </div>
        </div>
      </section>

      {/* The patient's own space. */}
      <section
        aria-labelledby="espace"
        className={`${section} grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.4fr]`}
      >
        <div className="lg:sticky lg:top-28 lg:self-start">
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
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {patientPages.map(({ href, name, text, icon }, index) => (
            <Reveal as="li" key={href} delay={index * 90}>
              <Link
                href={href}
                className="group flex h-full flex-col rounded-[28px] border border-[#E3E1D9] bg-white p-7 transition-[border-color,translate,box-shadow] duration-300 hover:-translate-y-1 hover:border-[#0B6E4F] hover:shadow-[0_20px_40px_-20px_rgb(15_30_27/0.3)]"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-[#E8F1EA] text-[#08513A] transition-colors duration-300 group-hover:bg-[#0B6E4F] group-hover:text-white">
                  <Icon name={icon} className="size-6" />
                </span>
                <span className={`${title} mt-6 text-3xl`}>{name}</span>
                <span className={`mt-2 ${muted}`}>{text}</span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Closing band: Tunis, and the two ways to start. */}
      <section className="px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="relative isolate overflow-hidden rounded-[36px] px-6 py-24 text-white sm:px-12 sm:py-32">
          <div data-hero-photo className="absolute inset-0 -z-10">
            <Image
              src={photos.tunisClock.src}
              alt=""
              fill
              sizes="100vw"
              placeholder="blur"
              className="object-cover"
            />
          </div>
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(6_38_28/0.9),rgb(6_38_28/0.35))]" />
          <div className="mx-auto max-w-6xl">
            <p
              className={`${title} max-w-3xl text-5xl leading-[1.02] sm:text-7xl`}
            >
              Prenez soin de vous,{" "}
              <em className="text-[#8FD3B0]">simplement.</em>
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/doctors" className={lightButton}>
                Trouver un médecin
              </Link>
              <Link href="/register" className={ghostButton}>
                Créer un compte
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ForDoctors />
      <PageMotion />
    </main>
  );
}
