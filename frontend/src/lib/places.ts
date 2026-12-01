/**
 * GitHub Pages serves the static export under `/demandos`. `next/image` leaves
 * the src unchanged when images are unoptimized, so the Pages base path has to
 * be part of the URL. Local and Vercel builds have no base path.
 */
export function placeSrc(file: string): string {
  const base = process.env.NEXT_PUBLIC_STATIC_DEMO === "1" ? "/demandos" : "";
  return `${base}/places/${file}`;
}

export type PlaceFrame = {
  file: string;
  alt: string;
  /** object-position for a landscape crop. Portrait sources are biased toward the subject. */
  position: string;
};

export const PLACES: Record<string, PlaceFrame> = {
  "victoria-falls": {
    file: "victoria-falls.jpg",
    alt: "Cobble path and stone railings on the Victoria Falls rainforest walk, with the falls in spray",
    position: "center 58%",
  },
  "devils-pool": {
    file: "devils-pool.jpg",
    alt: "Two swimmers and a Livingstone Island guide at Devil's Pool, on the lip of Victoria Falls",
    position: "center 66%",
  },
  "rhino-walk": {
    file: "rhino-walk.jpg",
    alt: "A visitor on the Mosi-oa-Tunya rhino walk, with three white rhinos on the red track",
    position: "center 44%",
  },
  "zambezi-cruise": {
    file: "zambezi-cruise.jpg",
    alt: "The African Queen on a Zambezi sunset cruise above Victoria Falls",
    position: "center 52%",
  },
  "livingstone-museum": {
    file: "livingstone-museum.jpg",
    alt: "Arched entrance of the Livingstone Museum, with the museum lettering above the doors",
    position: "center 34%",
  },
  "mukuni-village": {
    file: "mukuni-village.jpg",
    alt: "Traditional dancers in front of a thatched hut at Mukuni Village",
    position: "center 56%",
  },
  "mukuni-crafts": {
    file: "mukuni-crafts.jpg",
    alt: "Wooden bowls, animals, and beadwork on a Mukuni craft stall",
    position: "center 36%",
  },
};

export const POSTCARDS: Array<{ slug: string; label: string }> = [
  { slug: "zambezi-cruise", label: "Zambezi sunset" },
  { slug: "victoria-falls", label: "Eastern Cataract" },
  { slug: "mukuni-crafts", label: "Mukuni crafts" },
  { slug: "rhino-walk", label: "Rhino walk" },
];
