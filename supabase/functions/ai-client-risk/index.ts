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
    const { client_name, invoices } = await req.json()

    const summary = invoices.map((inv: any) => {
      const daysDiff = inv.paid_date && inv.due_date
        ? Math.floor((new Date(inv.paid_date).getTime() - new Date(inv.due_date).getTime()) / 86400000)
        : inv.status === 'overdue' ? 'toujours impayée' : 'en cours'
      return `${inv.number}: ${inv.total_ttc}€, statut=${inv.status}, retard=${daysDiff} jours`
    }).join('\n')

    const prompt = `Analyse le comportement de paiement du client "${client_name}" :
${summary}

Évalue le risque de non-paiement.
JSON uniquement :
{
  "score": 2,
  "label": "Bon",
  "explanation": "1 phrase max (max 80 chars)",
  "color": "blue"
}`

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        max_tokens: 200,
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
