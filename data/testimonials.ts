export type Testimonial = {
  name: string;
  role: string;
  company: string;
  comment: string;
};

export const testimonials: Testimonial[] = [
  {
    name: "Ndeye Ndoumde Niang",
    role: "Entrepreneuse",
    company: "Ndeye-Shop",
    comment:
      "Un travail sérieux et réactif, livré dans les délais avec une vraie attention au détail.",
  },
  {
    name: "Moussa Diop",
    role: "Responsable produit",
    company: "Superette Moussa",
    comment:
      "Excellente communication tout au long du projet et un résultat qui dépasse nos attentes.",
  },
  {
    name: "Maguette Diaw",
    role: "Commercante",
    company: "Boutique Sope Nabi",
    comment:
      "Un développeur qui comprend le besoin métier autant que la technique, rare et précieux.",
  },
];
