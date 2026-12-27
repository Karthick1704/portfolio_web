/**
 * "Beyond the Terminal" hobby cards.
 *
 * Each hobby shows a transparent cutout of Karthick (background removed from
 * the original photo), standing directly on the page. Files live in
 * /public/assets/hobbies/ as PNG (full resolution) and WebP (served first).
 * Without a cutout, the card falls back to its illustrated scene.
 */
export type Cutout = { png: string; webp: string; width: number; height: number; alt: string };

export type Hobby = {
  key: "artist" | "gamer" | "explorer";
  title: string;
  category: string;
  description: string;
  /** Short label for the matching island on the Grand Line strip. */
  isle: string;
  cutout?: Cutout;
};

export const hobbies: Hobby[] = [
  { key: "artist", title: "The Artist", category: "Drawing & Sketching", description: "Creating something from a blank canvas, one stroke at a time.", isle: "Ink Isle", cutout: { png: "/assets/hobbies/artist-transparent.png", webp: "/assets/hobbies/artist-transparent.webp", width: 932, height: 887, alt: "Karthick smiling as he sketches with a graphite pencil" } },
  { key: "gamer", title: "The Gamer", category: "Gaming & Exploration", description: "Different worlds, different challenges, endless adventures.", isle: "Pixel Reef", cutout: { png: "/assets/hobbies/gamer-transparent.png", webp: "/assets/hobbies/gamer-transparent.webp", width: 1053, height: 1017, alt: "Karthick holding a game controller, with headphones around his neck" } },
  { key: "explorer", title: "The Explorer", category: "Travel & Adventure", description: "Collecting experiences, not just destinations.", isle: "Far Horizon", cutout: { png: "/assets/hobbies/traveller-transparent.png", webp: "/assets/hobbies/traveller-transparent.webp", width: 771, height: 1248, alt: "Karthick with a backpack and a camera, ready to explore" } },
];
