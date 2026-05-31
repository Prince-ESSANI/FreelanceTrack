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
    const { invoice_number, amount_ttc, client_name, due_date, days_late, freelance_name, reminder_count } = await req.json()

    const tone = reminder_count === 1
      ? 'poli et professionnel, rappel amical'
      : reminder_count === 2
      ? 'ferme et direct, mention des pénalités de retard légales'
      : 'très ferme, mention explicite des voies de recours légales (mise en demeure, huissier)'

    const prompt = `Rédige un email de relance pour impayé en français.

Contexte :
- Freelance (expéditeur) : ${freelance_name}
- Client (destinataire) : ${client_name}
- Facture n° : ${invoice_number}
- Montant TTC : ${amount_ttc}€
- Date d'échéance : ${due_date}
- Jours de retard : ${days_late} jours
- Numéro de relance : ${reminder_count} (${tone})

Format de réponse JSON uniquement :
{
  "subject": "Objet de l'email (max 80 chars)",
  "body": "Corps de l'email complet avec salutation et signature",
  "urgency": "low"
}`

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
        max_tokens: 800,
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
