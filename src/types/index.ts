export type DocumentType = 'invoice' | 'quote'

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired'
export type DocumentStatus = InvoiceStatus | QuoteStatus

export interface Profile {
  id: string
  full_name: string
  siret: string
  address: string
  city: string
  postal_code: string
  email: string
  phone: string | null
  tva_number: string | null
  tva_applicable: boolean
  tva_rate: number
  iban: string | null
  payment_terms: number
  late_payment_rate: number
  recovery_fee: number
  invoice_prefix: string
  quote_prefix: string
  invoice_counter: number
  quote_counter: number
  logo_url: string | null
  stripe_payment_link: string | null
  paypal_email: string | null
  paypal_me_link: string | null
}

export interface Client {
  id: string
  user_id: string
  name: string
  siret: string | null
  address: string | null
  city: string | null
  postal_code: string | null
  email: string | null
  phone: string | null
  contact_name: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface LineItem {
  id?: string
  document_id?: string
  description: string
  quantity: number
  unit: string
  unit_price: number
  tva_rate: number
  total_ht?: number
  position: number
}

export interface Document {
  id: string
  user_id: string
  client_id: string | null
  type: DocumentType
  number: string
  status: DocumentStatus
  issue_date: string
  due_date: string | null
  service_date: string | null
  subject: string | null
  notes: string | null
  payment_conditions: string | null
  tva_applicable: boolean
  discount_percent: number
  total_ht: number
  total_tva: number
  total_ttc: number
  pdf_url: string | null
  converted_to_invoice_id: string | null
  paid_amount?: number
  paid_at?: string | null
  payment_method?: string | null
  created_at: string
  updated_at: string
  // Joins
  client?: Client
  line_items?: LineItem[]
}

export interface DocumentTotals {
  total_ht: number
  total_tva: number
  total_ttc: number
  total_discount: number
}

export interface DocumentFormData {
  client_id: string
  subject: string
  issue_date: string
  due_date: string
  service_date: string
  notes: string
  payment_conditions: string
  tva_applicable: boolean
  discount_percent: number
  line_items: LineItem[]
}
