import Image, { type StaticImageData } from "next/image";
import { BoxDrawing } from "@/components/medicine-drawing";
import { link, muted } from "@/lib/doctor-theme";
import capsules from "./photos/capsules.webp";
import inhaler from "./photos/inhaler.webp";
import tablets from "./photos/tablets.webp";

/** Our brands are invented, so a photo shows the form, never the product. */
const byForm: Partial<Record<string, StaticImageData>> = {
  comprimé: tablets,
  gélule: capsules,
  spray: inhaler,
};

/** Always next to the name and the form, so screen readers skip it. */
export function MedicinePhoto({ form }: { form: string }) {
  const photo = byForm[form];
  return photo ? (
    <Image
      src={photo}
      alt=""
      width={56}
      height={56}
      className="size-14 shrink-0 rounded-[14px] object-cover"
    />
  ) : (
    <BoxDrawing />
  );
}

const commons = "https://commons.wikimedia.org/wiki/File:";
const credits = [
  { by: "David Richfield", href: `${commons}FlattenedRoundPills.jpg` },
  { by: "Champlax", href: `${commons}Lisdexamfetamine_caps.jpg` },
  { by: "James Heilman, MD", href: `${commons}Salbutamol2.JPG` },
];

/** The licence asks for the names, the links and "recadrées". */
export function PhotoCredits() {
  return (
    <div className={`mt-2 text-sm ${muted}`}>
      <p>
        Photos d’illustration : elles montrent la forme du médicament, pas son
        apparence exacte.
      </p>
      <p className="mt-1">
        Photos recadrées de{" "}
        {credits.map(({ by, href }) => (
          <span key={href}>
            <a href={href} className={link}>
              {by}
            </a>
            ,{" "}
          </span>
        ))}
        licence{" "}
        <a
          href="https://creativecommons.org/licenses/by-sa/3.0/deed.fr"
          className={link}
        >
          CC BY-SA 3.0
        </a>
      </p>
    </div>
  );
}
