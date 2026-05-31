import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { Document, DocumentType, LineItem } from '../types'
import { useAuth } from '../context/AuthContext'
import { calculateTotals, generateDocumentNumber } from '../lib/document-utils'

export function useDocuments(type?: DocumentType) {
  const { user } = useAuth()
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDocuments = useCallback(async () => {
    if (!user) return
    try {
      setLoading(true)
      let query = supabase
        .from('documents')
        .select(`*, client:clients(*), line_items(*)`)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      if (type) query = query.eq('type', type)
      const { data, error } = await query
      if (error) throw error
      setDocuments(data ?? [])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user, type])

  useEffect(() => { fetchDocuments() }, [fetchDocuments])

  async function getDocument(id: string): Promise<Document | null> {
    const { data, error } = await supabase
      .from('documents')
      .select(`*, client:clients(*), line_items(*)`)
      .eq('id', id)
      .single()
    if (error) throw error
    return data
  }

  async function createDocument(
    docType: DocumentType,
    fields: Partial<Document>,
    lineItems: LineItem[],
    _profile: any
  ): Promise<Document> {
    const counterField = docType === 'invoice' ? 'invoice_counter' : 'quote_counter'
    const prefixField = docType === 'invoice' ? 'invoice_prefix' : 'quote_prefix'

    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select(`${counterField}, ${prefixField}`)
      .eq('id', user!.id)
      .single()
    if (profileError) throw profileError

    const profileRecord = profileData as Record<string, any>
    const currentCounter = profileRecord[counterField] as number
    const number = generateDocumentNumber(profileRecord[prefixField], currentCounter)
    const newCounter = currentCounter + 1

    const totals = calculateTotals(lineItems, fields.discount_percent ?? 0, fields.tva_applicable ?? false)

    const { data: doc, error: docError } = await supabase
      .from('documents')
      .insert({
        ...fields,
        user_id: user!.id,
        type: docType,
        number,
        total_ht: totals.total_ht,
        total_tva: totals.total_tva,
        total_ttc: totals.total_ttc,
      })
      .select()
      .single()
    if (docError) throw docError

    if (lineItems.length > 0) {
      const { error: itemsError } = await supabase
        .from('line_items')
        .insert(lineItems.map((item, i) => ({ ...item, document_id: doc.id, position: i })))
      if (itemsError) throw itemsError
    }

    await supabase.from('profiles').update({ [counterField]: newCounter }).eq('id', user!.id)

    await fetchDocuments()
    return doc
  }

  async function updateDocumentStatus(id: string, status: string) {
    const { error } = await supabase
      .from('documents')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error
    setDocuments(prev => prev.map(d => d.id === id ? { ...d, status: status as any } : d))
  }

  async function deleteDocument(id: string) {
    const { error } = await supabase.from('documents').delete().eq('id', id)
    if (error) throw error
    setDocuments(prev => prev.filter(d => d.id !== id))
  }

  async function duplicateDocument(id: string, profile: any): Promise<Document> {
    const original = await getDocument(id)
    if (!original) throw new Error('Document introuvable')
    return createDocument(
      original.type,
      {
        client_id: original.client_id,
        subject: original.subject ? `Copie - ${original.subject}` : undefined,
        notes: original.notes,
        payment_conditions: original.payment_conditions,
        tva_applicable: original.tva_applicable,
        discount_percent: original.discount_percent,
        issue_date: new Date().toISOString().split('T')[0],
        status: 'draft',
      },
      original.line_items ?? [],
      profile
    )
  }

  async function recordPayment(
    id: string,
    paidAmount: number,
    paidAt: string,
    paymentMethod: string,
    newStatus: string
  ): Promise<void> {
    const { error } = await supabase
      .from('documents')
      .update({
        paid_amount: paidAmount,
        paid_at: paidAt,
        payment_method: paymentMethod,
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
    if (error) throw error
    setDocuments(prev =>
      prev.map(d =>
        d.id === id
          ? { ...d, paid_amount: paidAmount, paid_at: paidAt, payment_method: paymentMethod, status: newStatus as any }
          : d
      )
    )
  }

  async function convertQuoteToInvoice(quoteId: string, profile: any): Promise<Document> {
    const quote = await getDocument(quoteId)
    if (!quote) throw new Error('Devis introuvable')

    const invoice = await createDocument(
      'invoice',
      {
        client_id: quote.client_id,
        subject: quote.subject,
        notes: quote.notes,
        payment_conditions: quote.payment_conditions,
        tva_applicable: quote.tva_applicable,
        discount_percent: quote.discount_percent,
        issue_date: new Date().toISOString().split('T')[0],
        status: 'draft',
      },
      quote.line_items ?? [],
      profile
    )

    await supabase
      .from('documents')
      .update({ status: 'accepted', converted_to_invoice_id: invoice.id })
      .eq('id', quoteId)

    return invoice
  }

  return {
    documents,
    loading,
    error,
    getDocument,
    createDocument,
    updateDocumentStatus,
    deleteDocument,
    duplicateDocument,
    recordPayment,
    convertQuoteToInvoice,
    refetch: fetchDocuments,
  }
}
