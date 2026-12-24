import { Metadata } from "next";
import HomeClient from "@/components/HomeClient";

const title = "Conception, Intégration & Optimisation IA";
const description = "Nous automatisons les opérations des agences immobilières partout en France grâce aux agents IA autonomes (n8n, Airtable, Claude) : réponse automatique, tri des demandes, relances.";

export const metadata: Metadata = {
  title,
  description,
  keywords: ["AI Operations Studio", "Denys Semanchuk", "automatisation immobilier", "n8n", "Airtable CRM", "Claude AI", "Soisy-sous-Montmorency", "integration IA"],
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/" },
  twitter: { title, description },
};

export default function Home() {
  return <HomeClient />;
}
