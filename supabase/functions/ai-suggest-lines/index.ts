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
    const { client_name, subject, existing_lines } = await req.json()

    const existingContext = existing_lines?.length > 0
      ? `Lignes déjà ajoutées :\n${existing_lines.map((l: any) => `- ${l.description} (${l.unit_price}€)`).join('\n')}`
      : 'Aucune ligne encore ajoutée.'

    const prompt = `Tu es un assistant pour freelances français.
Client : "${client_name || 'Non précisé'}"
Objet du document : "${subject || 'Non précisé'}"
${existingContext}

Propose 3 lignes de prestation supplémentaires pertinentes pour ce freelance.
Réponds UNIQUEMENT en JSON valide, sans markdown, sans explication :
{
  "suggestions": [
    { "description": "string (max 80 chars)", "unit_price": number, "unit": "string", "quantity": number },
    { "description": "string", "unit_price": number, "unit": "string", "quantity": number },
    { "description": "string", "unit_price": number, "unit": "string", "quantity": number }
  ]
}`

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 500,
        response_format: { type: 'json_object' },
      }),
    })

    const data = await response.json()
    const content = data.choices[0].message.content
    const parsed = JSON.parse(content)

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
