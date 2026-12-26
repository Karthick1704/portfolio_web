/**
 * "Beyond the Terminal" hobby cards.
 *
 * Each card shows an original illustrated scene drawn in code. To use a real
 * photo instead, put it under /public/hobbies/ and set `photo` to its path,
 * e.g. "/hobbies/sketchbook.jpg", with `photoAlt` describing it.
 */
export type Hobby = {
  key: "artist" | "gamer" | "explorer";
  title: string;
  category: string;
  description: string;
  /** Short label for the matching island on the Grand Line strip. */
  isle: string;
  photo: string | null;
  photoAlt?: string;
};

export const hobbies: Hobby[] = [
  { key: "artist", title: "The Artist", category: "Drawing & Sketching", description: "Creating something from a blank canvas, one stroke at a time.", isle: "Ink Isle", photo: null },
  { key: "gamer", title: "The Gamer", category: "Gaming & Exploration", description: "Different worlds, different challenges, endless adventures.", isle: "Pixel Reef", photo: null },
  { key: "explorer", title: "The Explorer", category: "Travel & Adventure", description: "Collecting experiences, not just destinations.", isle: "Far Horizon", photo: null },
];
