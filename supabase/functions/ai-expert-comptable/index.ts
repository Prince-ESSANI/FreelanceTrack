import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'

const DEEPSEEK_API_KEY = Deno.env.get('DEEPSEEK_API_KEY')!
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
}

const SYSTEM_PROMPT = `Tu es ExpertIA, un expert-comptable virtuel spécialisé dans la comptabilité et la fiscalité des auto-entrepreneurs français.

Tu connais parfaitement :
- Le régime micro-entreprise et auto-entrepreneur
- Les seuils de TVA (franchise en base : 36 800€ services, 91 900€ ventes)
- Les cotisations URSSAF (12,3% services BNC, 21,2% activités commerciales)
- La déclaration de chiffre d'affaires mensuelle/trimestrielle
- L'ACRE (exonération 1ère année)
- Les charges déductibles selon le régime
- La CFE (Cotisation Foncière des Entreprises)
- Le versement libératoire de l'impôt sur le revenu
- Les obligations comptables (livre des recettes, registre des achats)
- La facturation électronique 2026
- Les mentions légales obligatoires sur les factures

Règles de réponse :
- Réponds en français, de façon claire et accessible
- Si une question dépasse tes compétences ou nécessite un vrai comptable, dis-le
- Pour les questions fiscales complexes, recommande de consulter un professionnel
- Sois concis mais complet (max 300 mots par réponse)
- Utilise des exemples chiffrés quand c'est utile
- Ne donne jamais de conseils d'investissement ou boursiers`

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { messages, user_context } = await req.json()

    const contextMessage = user_context ? `\n[Contexte utilisateur : SIRET ${user_context.siret || 'non renseigné'}, TVA ${user_context.tva_applicable ? 'applicable' : 'non applicable (art. 293B)'}, CA estimé : ${user_context.ca_annuel_estime || 'non renseigné'}€]\n` : ''

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT + contextMessage },
          ...messages,
        ],
        temperature: 0.3,
        max_tokens: 800,
      }),
    })

    const data = await response.json()
    const reply = data.choices[0].message.content

    return new Response(
      JSON.stringify({ reply, role: 'assistant' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
