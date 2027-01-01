export type Testimonial = {
  id: string;
  name: string;
  designation: string;
  company?: string;
  photo: string | null;
  /** Soft pastel shown behind the portrait. */
  accentColor: string;
  testimonial: string;
  /** Optional project or collaboration label on the back of the badge. */
  tag?: string;
};

export const testimonials: Testimonial[] = [
  {
    id: "01",
    name: "Amsath Nazrin A",
    designation: "Application Engineer",
    company: "Amazon",
    photo: null,
    accentColor: "#EDE9FE",
    testimonial: "Karthick is sincere and works hard to resolve problems until the very end. He has actually helped us a lot in solving the problems.",
  },
  {
    id: "02",
    name: "Santhosh S",
    designation: "Application Engineer",
    company: "Amazon",
    photo: null,
    accentColor: "#DCFCE7",
    testimonial: "We have worked together and Karthick seems to be perfect in work and always aims for the perfection of the work.",
  },
  {
    id: "03",
    name: "Saravanan S",
    designation: "Software Development Engineer",
    company: "Amazon",
    photo: null,
    accentColor: "#FFE4D6",
    testimonial: "While we worked shortly, Karthick showed dedication in each task whether it is important or a subtask. He is always fun to work with.",
  },
  {
    id: "04",
    name: "Vanthana",
    designation: "Team Lead",
    company: "TCS",
    photo: null,
    accentColor: "#DBEAFE",
    testimonial: "Karthick has always shown a great passion for knowledge development and thrive to give the best to overcome the challenges with minimal support.",
  },
];
