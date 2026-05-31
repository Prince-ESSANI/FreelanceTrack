import { LineItem, DocumentTotals, Profile } from '../types'
import { format, addDays } from 'date-fns'

export function calculateTotals(
  items: LineItem[],
  discountPercent: number,
  tvaApplicable: boolean
): DocumentTotals {
  const subtotalHT = items.reduce((sum, item) => {
    return sum + round2(item.quantity * item.unit_price)
  }, 0)

  const totalDiscount = round2(subtotalHT * (discountPercent / 100))
  const totalHTAfterDiscount = round2(subtotalHT - totalDiscount)

  let totalTVA = 0
  if (tvaApplicable) {
    totalTVA = items.reduce((sum, item) => {
      const lineHT = round2(item.quantity * item.unit_price)
      const lineHTAfterDiscount = round2(lineHT * (1 - discountPercent / 100))
      return sum + round2(lineHTAfterDiscount * (item.tva_rate / 100))
    }, 0)
    totalTVA = round2(totalTVA)
  }

  return {
    total_ht: totalHTAfterDiscount,
    total_tva: totalTVA,
    total_ttc: round2(totalHTAfterDiscount + totalTVA),
    total_discount: totalDiscount,
  }
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(amount)
}

export function generateDocumentNumber(
  prefix: string,
  counter: number,
  year?: number
): string {
  const y = year ?? new Date().getFullYear()
  const padded = String(counter + 1).padStart(4, '0')
  return `${prefix}-${y}-${padded}`
}

export function getDueDate(issueDate: string, paymentTerms: number): string {
  const date = new Date(issueDate)
  return format(addDays(date, paymentTerms), 'yyyy-MM-dd')
}

export function getDefaultPaymentConditions(profile: Profile): string {
  const lines = [
    `Paiement à ${profile.payment_terms} jours à compter de la date de facturation.`,
    `En cas de retard de paiement, des pénalités de retard au taux de ${profile.late_payment_rate}% par an seront appliquées.`,
    `Une indemnité forfaitaire pour frais de recouvrement de ${profile.recovery_fee}€ sera due (Art. L.441-10 du Code de commerce).`,
  ]
  if (!profile.tva_applicable) {
    lines.push('TVA non applicable, article 293 B du CGI.')
  }
  return lines.join('\n')
}

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Brouillon',
  sent: 'Envoyé',
  paid: 'Payé',
  overdue: 'En retard',
  cancelled: 'Annulé',
  accepted: 'Accepté',
  rejected: 'Refusé',
  expired: 'Expiré',
}

export const STATUS_COLORS: Record<string, string> = {
  draft: '#888780',
  sent: '#185FA5',
  paid: '#0F6E56',
  overdue: '#993C1D',
  cancelled: '#888780',
  accepted: '#0F6E56',
  rejected: '#993C1D',
  expired: '#888780',
}
