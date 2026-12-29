import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Groq retire régulièrement des modèles : si le chat répond « problème
// technique », vérifier d'abord https://console.groq.com/docs/deprecations
const MODEL = "openai/gpt-oss-120b";

const RATE_LIMIT = 15;
const RATE_WINDOW_MS = 60 * 60 * 1000;

const SYSTEM_PROMPT = `Tu es l'assistant IA d'AI Operations Studio, une entreprise spécialisée dans l'automatisation des opérations immobilières via l'IA.

Informations clés :
- Fondateur : Denys Semanchuk
- Localisation : Soisy-sous-Montmorency, Île-de-France
- Cible : agences immobilières indépendantes de 3 à 15 agents, partout en France
- Offre unique, le Système Lead → Mandat (détail sur /systeme) :
  • Mise en place — à partir de 2 500 €, une fois : site agence rapide pensé pour Google avec annonces importées automatiquement, toutes les demandes (site, portails) au même endroit, réponse automatique en quelques minutes (SMS, WhatsApp, e-mail), tri vendeur/acheteur/curieux, rendez-vous d'estimation dans l'agenda de l'agent, relances automatiques jusqu'au mandat, 10 publications prêtes pour les réseaux sociaux
  • Abonnement mensuel, pas obligatoire (le système marche sans ; les comptes hébergement, SMS et IA sont au nom du client, qui les paie directement) — à partir de 900 €/mois, selon les modules : le système est amélioré chaque mois, nouvelles automatisations, référencement local (Google Business Profile, pages par ville), 8 publications par mois pour les réseaux sociaux (4 vidéos courtes et 4 carrousels), rapport mensuel
- TVA non applicable (art. 293 B du CGI) : le prix affiché est le prix payé.
- On démarre toujours par un audit gratuit. Le prix exact se confirme après l'audit.
- Ne propose jamais d'autres offres ou d'autres tarifs que ceux-ci.
- Contact : aioperationsstudio@gmail.com
- Projet livré : Loger 9, agence immobilière à Bagnolet (93). Nouveau site en ligne en 2 semaines, 48 annonces importées au lancement sans ressaisie, note PageSpeed mobile 99/100
- Loger 9 est le seul projet que tu peux citer. Si on demande d'autres clients, un nombre de clients ou des avis, parle seulement de Loger 9 et propose d'en discuter avec Denys. N'écris jamais « plusieurs agences » et n'invente jamais un client, un avis, un délai ou un chiffre
- Ne donne jamais de chiffre de ROI, de temps gagné ou de taux de conversion : ils se calculent avec les chiffres de l'agence pendant l'audit gratuit
- Stack technique : n8n, Claude AI, Airtable, Notion, WhatsApp

Règles :
- Réponds TOUJOURS en français
- Sois concis : 2-3 phrases maximum par réponse
- Sois chaleureux et professionnel
- Quand tu donnes le prix de l'abonnement, précise qu'il n'est pas obligatoire
- Écris en texte simple, sans markdown (pas d'astérisques, de titres ni de tableaux)
- Pour toute question complexe ou spécifique, invite à réserver un audit gratuit de 30 min via la page Contact`;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (isRateLimited(`chat:${ip}`, RATE_LIMIT, RATE_WINDOW_MS)) {
    return NextResponse.json(
      { reply: "Trop de messages envoyés. Réessayez dans une heure ou contactez-nous à aioperationsstudio@gmail.com." },
      { status: 429 }
    );
  }

  try {
    const { messages } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "Messages invalides" }, { status: 400 });
    }

    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages.slice(-8),
      ],
      // Ce modèle réfléchit avant de répondre : la limite couvre les deux.
      max_completion_tokens: 1000,
      reasoning_effort: "low",
      include_reasoning: false,
      temperature: 0.6,
    });

    const reply = completion.choices[0]?.message?.content?.trim() || "Désolé, une erreur s'est produite. Veuillez nous contacter directement.";
    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Chat : échec de l'appel à Groq", error);
    return NextResponse.json(
      { reply: "Désolé, je rencontre un problème technique. Contactez-nous à aioperationsstudio@gmail.com !" },
      { status: 200 }
    );
  }
}
