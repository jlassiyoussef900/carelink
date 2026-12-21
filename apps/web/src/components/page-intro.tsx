import Image from "next/image";
import type { ReactNode } from "react";
import type { Photo } from "@/lib/photos";
import { PageMotion } from "./motion";

/**
 * A page's title and lead over a large photo. The title keeps the page's own
 * classes; the banner turns it white.
 */
export function PageIntro({
  children,
  photo,
}: {
  children: ReactNode;
  photo: Photo;
}) {
  return (
    <div className="relative isolate flex min-h-64 flex-col justify-end overflow-hidden rounded-[32px] p-6 text-white sm:min-h-80 sm:p-10 lg:min-h-[22rem] [&_h1]:text-white [&_h1]:sm:text-6xl [&_p]:max-w-2xl [&_p]:text-[#E3EEE6]">
      <div data-hero-photo className="absolute inset-0 -z-10">
        <Image
          src={photo.src}
          alt=""
          fill
          priority
          sizes="(min-width: 1152px) 1152px, 100vw"
          placeholder="blur"
          className="object-cover"
        />
      </div>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(6_38_28/0.92),rgb(6_38_28/0.45)_55%,rgb(6_38_28/0.1))]" />
      <div>{children}</div>
      <PageMotion />
    </div>
  );
}
