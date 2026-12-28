import type { LucideIcon } from "lucide-react";
import { Code2, Server, Layers, Container } from "lucide-react";

export type Service = {
  title: string;
  description: string;
  icon: LucideIcon;
};

export const services: Service[] = [
  {
    title: "Developpement Web",
    description: "Création d'applications web modernes et performantes.",
    icon: Code2,
  },
  {
    title: "Developpement Backend",
    description: "APIs, architecture serveur, bases de données et systèmes métier.",
    icon: Server,
  },
  {
    title: "Developpeur Full-Stack",
    description: "Développement complet d'applications web, du schéma de données à l'interface.",
    icon: Layers,
  },
  {
    title: "DevOps",
    description: "Déploiement, automatisation, CI/CD et infrastructure.",
    icon: Container,
  },
];
