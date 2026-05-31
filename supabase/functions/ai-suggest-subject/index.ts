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
    const { client_name, doc_type, line_items } = await req.json()

    const lines = line_items?.map((l: any) => l.description).filter(Boolean).join(', ') || 'Non précisé'
    const docLabel = doc_type === 'invoice' ? 'facture' : 'devis'

    const prompt = `Propose 3 objets professionnels courts pour un(e) ${docLabel} adressé(e) à "${client_name}".
Prestations : ${lines}
Chaque objet doit faire max 60 caractères, être en français, professionnel et descriptif.
JSON uniquement : { "subjects": ["string", "string", "string"] }`

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.8,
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
