import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'

const DEEPSEEK_API_KEY = Deno.env.get('DEEPSEEK_API_KEY')!
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const {
      month_label,
      revenue_collected,
      revenue_pending,
      invoice_count,
      quote_count,
      conversion_rate,
      top_clients,
      overdue_count,
      prev_month_revenue,
    } = await req.json()

    const growth = prev_month_revenue > 0
      ? `${(((revenue_collected - prev_month_revenue) / prev_month_revenue) * 100).toFixed(1)}%`
      : 'N/A (premier mois)'

    const prompt = `Tu es un conseiller financier pour freelances français. Voici les données du mois de ${month_label} :

- CA encaissé : ${revenue_collected}€ (${growth} vs mois précédent)
- CA en attente : ${revenue_pending}€
- Factures émises : ${invoice_count}
- Devis émis : ${quote_count}
- Taux de conversion devis→facture : ${conversion_rate}%
- Factures en retard : ${overdue_count}
- Top clients : ${top_clients.map((c: any) => `${c.name} (${c.total}€)`).join(', ')}

Rédige un bilan mensuel en 3 paragraphes courts (max 4 phrases chacun) :
1. Performance générale du mois (chiffres clés, comparaison mois précédent)
2. Points d'attention identifiés (impayés, taux de conversion, concentration client)
3. Un conseil actionnable concret et précis pour le mois prochain

Réponds en JSON uniquement :
{
  "title": "Titre accrocheur du bilan (max 50 chars)",
  "performance": "Paragraphe 1",
  "attention": "Paragraphe 2",
  "conseil": "Paragraphe 3",
  "score": 7,
  "score_label": "Bon"
}`

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.5,
        max_tokens: 1000,
        response_format: { type: 'json_object' },
      }),
    })

    const data = await response.json()
    const parsed = JSON.parse(data.choices[0].message.content)

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
