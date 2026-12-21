import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { artBackground } from "@/lib/art";
import { PageMotion } from "./motion";

/** A page's title and lead in a card, with the page's illustration beside them. */
export function PageIntro({
  children,
  art,
}: {
  children: ReactNode;
  art: StaticImageData;
}) {
  return (
    <div
      className={`${artBackground} grid items-center overflow-hidden rounded-[32px] border border-[#E3E1D9] sm:grid-cols-[1fr_minmax(0,24rem)] lg:grid-cols-[1fr_30rem] [&_h1]:sm:text-6xl [&_p]:max-w-xl`}
    >
      <div className="p-6 sm:p-10">{children}</div>
      <div data-float className="relative hidden aspect-[3/2] sm:block">
        <Image
          src={art}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 480px, 384px"
          placeholder="blur"
          className="object-cover"
        />
      </div>
      <PageMotion />
    </div>
  );
}
