import { supabase } from '../lib/supabase'
import { LineItem } from '../types'

const BASE = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '') + '/functions/v1'

const lastCallTime: Record<string, number> = {}

async function callEdgeFunction(name: string, body: object) {
  const now = Date.now()
  if (lastCallTime[name] && now - lastCallTime[name] < 1000) {
    throw new Error('Trop de requêtes. Veuillez patienter un instant.')
  }
  lastCallTime[name] = now

  const { data } = await supabase.auth.getSession()
  const token = data?.session?.access_token

  const res = await fetch(`${BASE}/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const errorBody = await res.text()
    throw new Error(`Edge Function "${name}" failed (${res.status}): ${errorBody}`)
  }
  return res.json()
}

export const aiAPI = {
  suggestLines: (clientName: string, subject: string, existingLines: LineItem[]) =>
    callEdgeFunction('ai-suggest-lines', {
      client_name: clientName,
      subject,
      existing_lines: existingLines,
    }),

  generateReminder: (params: {
    invoice_number: string
    amount_ttc: number
    client_name: string
    due_date: string
    days_late: number
    freelance_name: string
    reminder_count: number
  }) => callEdgeFunction('ai-reminder', params),

  monthlyDigest: (params: {
    month_label: string
    revenue_collected: number
    revenue_pending: number
    invoice_count: number
    quote_count: number
    conversion_rate: number
    top_clients: { name: string; total: number }[]
    overdue_count: number
    prev_month_revenue: number
  }) => callEdgeFunction('ai-monthly-digest', params),

  suggestSubject: (clientName: string, docType: 'invoice' | 'quote', lineItems: LineItem[]) =>
    callEdgeFunction('ai-suggest-subject', {
      client_name: clientName,
      doc_type: docType,
      line_items: lineItems,
    }),

  clientRisk: (clientName: string, invoices: any[]) =>
    callEdgeFunction('ai-client-risk', {
      client_name: clientName,
      invoices,
    }),

  expertComptable: (messages: { role: 'user' | 'assistant'; content: string }[], userContext?: { siret?: string; tva_applicable?: boolean }) =>
    callEdgeFunction('ai-expert-comptable', {
      messages,
      user_context: userContext,
    }),
}

export interface LineSuggestion {
  description: string
  unit_price: number
  unit: string
  quantity: number
}

export interface ReminderResult {
  subject: string
  body: string
  urgency: 'low' | 'medium' | 'high'
}

export interface DigestResult {
  title: string
  performance: string
  attention: string
  conseil: string
  score: number
  score_label: 'Excellent' | 'Bon' | 'Moyen' | 'Difficile'
}

export interface RiskResult {
  score: number
  label: string
  explanation: string
  color: 'green' | 'blue' | 'amber' | 'orange' | 'red'
}
