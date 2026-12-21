import type { Metadata } from "next";
import Image from "next/image";
import { container, link, muted, page, pageTitle } from "@/lib/doctor-theme";
import { photos } from "@/lib/photos";

export const metadata: Metadata = { title: "Crédits photos | CareLink" };

/** Every photo of the site, with its photographer, as the Unsplash licence asks. */
export default function CreditsPage() {
  return (
    <main lang="fr" className={page}>
      <div className={container}>
        <h1 className={pageTitle}>Crédits photos</h1>
        <p className={`mt-3 max-w-2xl text-lg ${muted}`}>
          Les photos viennent d’Unsplash et sont utilisées sous la{" "}
          <a href="https://unsplash.com/license" className={link}>
            licence Unsplash
          </a>
          . Les personnes photographiées ne sont ni des médecins ni des patients
          de CareLink.
        </p>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Object.values(photos).map((photo) => (
            <li key={photo.alt}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
                  placeholder="blur"
                  className="object-cover"
                />
              </div>
              <p className="mt-3 text-sm">
                Photo de{" "}
                <a
                  href={`https://unsplash.com/@${photo.username}?utm_source=carelink&utm_medium=referral`}
                  className={link}
                >
                  {photo.author}
                </a>{" "}
                sur Unsplash
              </p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
