import type { StaticImageData } from "next/image";
import blueStreet from "@/assets/photos/blue-street.webp";
import consultation from "@/assets/photos/consultation.webp";
import faience from "@/assets/photos/faience.webp";
import grandfather from "@/assets/photos/grandfather.webp";
import hands from "@/assets/photos/hands.webp";
import labPlate from "@/assets/photos/lab-plate.webp";
import labTubes from "@/assets/photos/lab-tubes.webp";
import medicines from "@/assets/photos/medicines.webp";
import medinaDoor from "@/assets/photos/medina-door.webp";
import medinaLane from "@/assets/photos/medina-lane.webp";
import motherChild from "@/assets/photos/mother-child.webp";
import pharmacistAdvice from "@/assets/photos/pharmacist-advice.webp";
import pharmacistShelves from "@/assets/photos/pharmacist-shelves.webp";
import reception from "@/assets/photos/reception.webp";
import sidiBouSaid from "@/assets/photos/sidi-bou-said.webp";
import tunisClock from "@/assets/photos/tunis-clock.webp";

/**
 * The photos of the site, from Unsplash (free to use under the Unsplash
 * licence, downloaded on 2026-12-21). The people in them are not CareLink's
 * doctors or patients: those are invented, like all the data.
 */
export type Photo = {
  src: StaticImageData;
  /** French, for screen readers, when the photo says something. */
  alt: string;
  author: string;
  username: string;
};

const photo = (
  src: StaticImageData,
  alt: string,
  author: string,
  username: string,
): Photo => ({ src, alt, author, username });

export const photos = {
  sidiBouSaid: photo(
    sidiBouSaid,
    "Sidi Bou Saïd, ses maisons blanches et la mer",
    "ferdaous fellah",
    "doussafh",
  ),
  medinaLane: photo(
    medinaLane,
    "Une ruelle blanche et bleue de Sidi Bou Saïd",
    "Alex Vasey",
    "alexrvasey",
  ),
  blueStreet: photo(
    blueStreet,
    "Une rue aux balcons bleus",
    "Ondrej Bocek",
    "ondrejbocek",
  ),
  medinaDoor: photo(
    medinaDoor,
    "Une porte en bois dans la médina de Tunis",
    "Brahim Guedich",
    "brahimguedich",
  ),
  faience: photo(
    faience,
    "Des carreaux de faïence tunisienne",
    "Brahim Guedich",
    "brahimguedich",
  ),
  tunisClock: photo(
    tunisClock,
    "La tour de l’horloge de l’avenue Habib Bourguiba, à Tunis",
    "Hammami Ghazi",
    "ghaziihammami",
  ),
  consultation: photo(
    consultation,
    "Une médecin reçoit un patient dans son cabinet",
    "Vitaly Gariev",
    "silverkblack",
  ),
  motherChild: photo(
    motherChild,
    "Un médecin reçoit une mère et son enfant",
    "Vitaly Gariev",
    "silverkblack",
  ),
  grandfather: photo(
    grandfather,
    "Une médecin reçoit un grand-père et son petit-fils",
    "Vitaly Gariev",
    "silverkblack",
  ),
  pharmacistShelves: photo(
    pharmacistShelves,
    "Une pharmacienne devant ses rayons",
    "National Cancer Institute",
    "nci",
  ),
  pharmacistAdvice: photo(
    pharmacistAdvice,
    "Un pharmacien conseille une patiente",
    "National Cancer Institute",
    "nci",
  ),
  medicines: photo(
    medicines,
    "Des comprimés et des gélules de toutes les couleurs",
    "Myriam Zilles",
    "myriamzilles",
  ),
  labPlate: photo(
    labPlate,
    "Une pipette remplit une plaque d’analyses",
    "Louis Reed",
    "_louisreed",
  ),
  labTubes: photo(
    labTubes,
    "Des tubes à essai colorés dans un laboratoire",
    "Ryan Zazueta",
    "iza_y_ah",
  ),
  reception: photo(
    reception,
    "L’accueil d’un établissement de santé",
    "Martha Dominguez de Gouveia",
    "m_dominguez_marketing",
  ),
  hands: photo(
    hands,
    "Deux mains qui se tiennent",
    "Nani Chavez",
    "nanichavez",
  ),
} satisfies Record<string, Photo>;
