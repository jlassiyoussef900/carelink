"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { muted, title } from "@/lib/doctor-theme";
import { art, artBackground } from "@/lib/art";

const steps = [
  {
    name: "Choisissez un créneau",
    text: "Comparez les médecins par spécialité, ville, langue et premier créneau libre. Pas besoin de compte pour chercher.",
    photo: art.hero,
  },
  {
    name: "Le médecin confirme",
    text: "Vous recevez une notification. Vous pouvez ensuite déplacer ou annuler le rendez-vous, et un rappel arrive la veille.",
    photo: art.doctorConfirms,
  },
  {
    name: "Suivez votre tour",
    text: "Une fois au cabinet, voyez votre place dans la file et une estimation de l’attente, sans rester debout à l’accueil.",
    photo: art.waitingRoom,
  },
];

/**
 * The three steps beside an illustration that changes as the reader reaches each
 * step. On phones each step has its own illustration.
 */
export function StepsShowcase() {
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(Number((entry.target as HTMLElement).dataset.index));
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const item of items.current) if (item) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div
        aria-hidden="true"
        className={`${artBackground} relative hidden overflow-hidden rounded-[32px] border border-[#E3E1D9] lg:sticky lg:top-28 lg:block lg:h-[26rem] lg:self-start`}
      >
        {steps.map(({ photo }, index) => (
          <Image
            key={index}
            src={photo}
            alt=""
            fill
            sizes="(min-width: 1024px) 560px, 100vw"
            placeholder="blur"
            className={`object-cover transition-[opacity,scale] duration-700 ease-out ${
              index === active ? "scale-100 opacity-100" : "scale-105 opacity-0"
            }`}
          />
        ))}
        <div className="absolute inset-x-0 bottom-0 p-6">
          <p className="flex gap-2">
            {steps.map(({ name }, index) => (
              <span
                key={name}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  index === active ? "w-12 bg-[#0B6E4F]" : "w-6 bg-[#0B6E4F]/25"
                }`}
              />
            ))}
          </p>
        </div>
      </div>

      <ol className="space-y-6 lg:space-y-0">
        {steps.map(({ name, text, photo }, index) => (
          <li
            key={name}
            ref={(element) => {
              items.current[index] = element;
            }}
            data-index={index}
            className={`rounded-[28px] p-6 transition-colors duration-500 sm:p-8 lg:flex lg:min-h-[22rem] lg:flex-col lg:justify-center ${
              index === active ? "lg:bg-white" : ""
            }`}
          >
            <div
              className={`${artBackground} relative mb-6 aspect-[3/2] overflow-hidden rounded-3xl lg:hidden`}
            >
              <Image
                src={photo}
                alt=""
                fill
                sizes="100vw"
                placeholder="blur"
                className="object-cover"
              />
            </div>
            <span
              aria-hidden="true"
              className={`${title} text-7xl leading-none transition-colors duration-500 ${
                index === active ? "text-[#0B6E4F]" : "text-[#C9D6CE]"
              }`}
            >
              0{index + 1}
            </span>
            <h3 className={`${title} mt-4 text-3xl sm:text-4xl`}>{name}</h3>
            <p className={`mt-3 max-w-md text-lg ${muted}`}>{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
