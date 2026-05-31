import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { File, Paths } from 'expo-file-system'
import { Document, Profile } from '../types'
import { formatCurrency, STATUS_LABELS } from './document-utils'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  try {
    return format(new Date(dateStr), 'd MMMM yyyy', { locale: fr })
  } catch {
    return dateStr
  }
}

function escapeXml(str: string | null | undefined): string {
  if (!str) return ''
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function generateFacturXML(doc: Document, profile: Profile): string {
  const isInvoice = doc.type === 'invoice'
  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice
  xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
  xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
  xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">

  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:factur-x.eu:1p0:minimum</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>

  <rsm:ExchangedDocument>
    <ram:ID>${escapeXml(doc.number)}</ram:ID>
    <ram:TypeCode>${isInvoice ? '380' : '84'}</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">${doc.issue_date.replace(/-/g, '')}</udt:DateTimeString>
    </ram:IssueDateTime>
  </rsm:ExchangedDocument>

  <rsm:SupplyChainTradeTransaction>
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${escapeXml(profile.full_name)}</ram:Name>
        <ram:SpecifiedLegalOrganization>
          <ram:ID schemeID="0002">${escapeXml(profile.siret)}</ram:ID>
        </ram:SpecifiedLegalOrganization>
        <ram:PostalTradeAddress>
          <ram:CountryID>FR</ram:CountryID>
        </ram:PostalTradeAddress>
        ${profile.tva_number ? `<ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">${escapeXml(profile.tva_number)}</ram:ID>
        </ram:SpecifiedTaxRegistration>` : ''}
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${escapeXml(doc.client?.name ?? 'Client')}</ram:Name>
        ${doc.client?.siret ? `<ram:SpecifiedLegalOrganization>
          <ram:ID schemeID="0002">${escapeXml(doc.client.siret)}</ram:ID>
        </ram:SpecifiedLegalOrganization>` : ''}
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>

    <ram:ApplicableHeaderTradeDelivery/>

    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${doc.total_ht.toFixed(2)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${doc.total_ht.toFixed(2)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">${doc.total_tva.toFixed(2)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${doc.total_ttc.toFixed(2)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${doc.total_ttc.toFixed(2)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>

</rsm:CrossIndustryInvoice>`
}

export async function exportFacturXML(doc: Document, profile: Profile): Promise<void> {
  const xml = generateFacturXML(doc, profile)
  const filename = `${doc.number.replace(/[^a-zA-Z0-9-_]/g, '_')}-facturx.xml`
  const file = new File(Paths.cache, filename)
  file.create({ overwrite: true })
  file.write(xml)
  const isAvailable = await Sharing.isAvailableAsync()
  if (isAvailable) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/xml',
      dialogTitle: `Partager ${filename}`,
      UTI: 'public.xml',
    })
  }
}

export function generateInvoiceHTML(doc: Document, profile: Profile): string {
  const isInvoice = doc.type === 'invoice'
  const title = isInvoice ? 'FACTURE' : 'DEVIS'
  const client = doc.client

  const itemsHTML = (doc.line_items ?? []).map((item, i) => `
    <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f8f9fa'};">
      <td style="padding:10px 12px; font-size:13px; color:#1a1a1a;">${item.description}</td>
      <td style="padding:10px 12px; text-align:center; font-size:13px; color:#1a1a1a;">${item.quantity} ${item.unit}</td>
      <td style="padding:10px 12px; text-align:right; font-size:13px; color:#1a1a1a;">${formatCurrency(item.unit_price)}</td>
      ${doc.tva_applicable ? `<td style="padding:10px 12px; text-align:center; font-size:13px; color:#1a1a1a;">${item.tva_rate}%</td>` : ''}
      <td style="padding:10px 12px; text-align:right; font-size:13px; font-weight:600; color:#1a1a1a;">${formatCurrency((item.total_ht ?? item.quantity * item.unit_price))}</td>
    </tr>
  `).join('')

  const discountRow = doc.discount_percent > 0 ? `
    <tr>
      <td colspan="3" style="padding:8px 12px; text-align:right; font-size:13px; color:#666;">Remise (${doc.discount_percent}%)</td>
      <td style="padding:8px 12px; text-align:right; font-size:13px; color:#993C1D;">- ${formatCurrency(doc.total_ht * doc.discount_percent / 100)}</td>
    </tr>
  ` : ''

  const tvaRow = doc.tva_applicable ? `
    <tr>
      <td colspan="3" style="padding:6px 12px; text-align:right; font-size:13px; color:#666;">TVA</td>
      <td style="padding:6px 12px; text-align:right; font-size:13px; color:#1a1a1a;">${formatCurrency(doc.total_tva)}</td>
    </tr>
  ` : ''

  const tvaHeader = doc.tva_applicable ? `<th style="padding:10px 12px; text-align:center; font-size:12px; color:#fff; background:#1a2744; font-weight:600;">TVA</th>` : ''

  const statusColors: Record<string, { bg: string; color: string }> = {
    paid: { bg: '#d4f4e8', color: '#065f46' },
    sent: { bg: '#dbeafe', color: '#1e40af' },
  }
  const sc = statusColors[doc.status] ?? { bg: '#f0f0f0', color: '#555' }

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; color: #1a1a1a; background: #fff; }
    .page { max-width: 800px; margin: 0 auto; padding: 48px 40px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
    .logo-area { max-width: 200px; }
    .logo-area img { max-width: 160px; max-height: 80px; object-fit: contain; }
    .company-name { font-size: 22px; font-weight: 700; color: #1a2744; }
    .doc-title-area { text-align: right; }
    .doc-type { font-size: 32px; font-weight: 800; color: #1a2744; letter-spacing: -0.5px; }
    .doc-number { font-size: 16px; color: #666; margin-top: 4px; }
    .doc-date { font-size: 13px; color: #888; margin-top: 4px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-bottom: 40px; }
    .info-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #888; margin-bottom: 8px; }
    .info-name { font-size: 15px; font-weight: 600; color: #1a1a1a; margin-bottom: 4px; }
    .info-line { font-size: 13px; color: #555; line-height: 1.6; }
    .separator { height: 2px; background: linear-gradient(90deg, #1a2744, #3b82f6); margin: 32px 0; border-radius: 2px; }
    .meta-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 32px; }
    .meta-box { background: #f8f9fa; border-radius: 8px; padding: 12px; }
    .meta-box-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #888; margin-bottom: 4px; }
    .meta-box-value { font-size: 13px; font-weight: 600; color: #1a1a1a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    thead tr { background: #1a2744; }
    th { padding: 10px 12px; text-align: left; font-size: 12px; color: #fff; font-weight: 600; }
    tbody tr { border-bottom: 1px solid #f0f0f0; }
    .totals { margin-left: auto; width: 280px; }
    .totals-table { width: 100%; }
    .totals-table td { padding: 6px 4px; font-size: 13px; }
    .totals-total { background: #1a2744; border-radius: 8px; padding: 14px 16px; display: flex; justify-content: space-between; align-items: center; margin-top: 8px; }
    .totals-total-label { font-size: 14px; font-weight: 700; color: #fff; }
    .totals-total-value { font-size: 20px; font-weight: 800; color: #fff; }
    .notes-section { margin-top: 32px; padding-top: 24px; border-top: 1px solid #e8e8e8; }
    .notes-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #888; margin-bottom: 8px; }
    .notes-text { font-size: 12px; color: #666; line-height: 1.6; white-space: pre-line; }
    .footer { margin-top: 48px; padding-top: 20px; border-top: 1px solid #e8e8e8; text-align: center; }
    .footer-text { font-size: 11px; color: #aaa; line-height: 1.8; }
    .status-badge { display: inline-block; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; background: ${sc.bg}; color: ${sc.color}; }
  </style>
</head>
<body>
<div class="page">
  <div class="header">
    <div class="logo-area">
      ${profile.logo_url ? `<img src="${profile.logo_url}" alt="Logo">` : `<div class="company-name">${profile.full_name}</div>`}
      ${profile.logo_url ? `<div style="font-size:14px; font-weight:600; color:#1a2744; margin-top:8px;">${profile.full_name}</div>` : ''}
    </div>
    <div class="doc-title-area">
      <div class="doc-type">${title}</div>
      <div class="doc-number">N° ${doc.number}</div>
      <div class="doc-date">${formatDate(doc.issue_date)}</div>
      <div style="margin-top:8px;"><span class="status-badge">${STATUS_LABELS[doc.status] ?? doc.status}</span></div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-block">
      <div class="info-label">De</div>
      <div class="info-name">${profile.full_name}</div>
      <div class="info-line">${profile.address}</div>
      <div class="info-line">${profile.postal_code} ${profile.city}</div>
      ${profile.email ? `<div class="info-line">${profile.email}</div>` : ''}
      ${profile.phone ? `<div class="info-line">${profile.phone}</div>` : ''}
      ${profile.siret ? `<div class="info-line" style="margin-top:6px; font-size:12px; color:#888;">SIRET : ${profile.siret}</div>` : ''}
      ${profile.tva_number ? `<div class="info-line" style="font-size:12px; color:#888;">N° TVA : ${profile.tva_number}</div>` : ''}
    </div>
    <div class="info-block">
      <div class="info-label">Pour</div>
      ${client ? `
        <div class="info-name">${client.name}</div>
        ${client.contact_name ? `<div class="info-line">${client.contact_name}</div>` : ''}
        ${client.address ? `<div class="info-line">${client.address}</div>` : ''}
        ${(client.postal_code || client.city) ? `<div class="info-line">${client.postal_code ?? ''} ${client.city ?? ''}</div>` : ''}
        ${client.email ? `<div class="info-line">${client.email}</div>` : ''}
        ${client.siret ? `<div class="info-line" style="margin-top:6px; font-size:12px; color:#888;">SIRET : ${client.siret}</div>` : ''}
      ` : '<div class="info-line" style="color:#888;">Client non renseigné</div>'}
    </div>
  </div>

  ${doc.subject || doc.service_date || doc.due_date ? `
  <div class="meta-grid">
    ${doc.subject ? `<div class="meta-box"><div class="meta-box-label">Objet</div><div class="meta-box-value">${doc.subject}</div></div>` : ''}
    ${doc.service_date ? `<div class="meta-box"><div class="meta-box-label">Date de prestation</div><div class="meta-box-value">${formatDate(doc.service_date)}</div></div>` : ''}
    ${doc.due_date && isInvoice ? `<div class="meta-box"><div class="meta-box-label">Date d'échéance</div><div class="meta-box-value">${formatDate(doc.due_date)}</div></div>` : ''}
    ${!isInvoice && doc.due_date ? `<div class="meta-box"><div class="meta-box-label">Validité jusqu'au</div><div class="meta-box-value">${formatDate(doc.due_date)}</div></div>` : ''}
  </div>
  ` : ''}

  <div class="separator"></div>

  <table>
    <thead>
      <tr>
        <th style="width:45%;">Description</th>
        <th style="width:15%; text-align:center;">Qté / Unité</th>
        <th style="width:15%; text-align:right;">Prix unitaire HT</th>
        ${tvaHeader}
        <th style="width:${doc.tva_applicable ? '15%' : '25%'}; text-align:right;">Total HT</th>
      </tr>
    </thead>
    <tbody>
      ${itemsHTML}
    </tbody>
  </table>

  <div class="totals">
    <table class="totals-table">
      <tbody>
        ${discountRow}
        <tr>
          <td style="color:#666;">Total HT</td>
          <td style="text-align:right; font-weight:600;">${formatCurrency(doc.total_ht)}</td>
        </tr>
        ${tvaRow}
        ${!doc.tva_applicable ? `
        <tr>
          <td colspan="2" style="font-size:11px; color:#888; padding-top:8px; font-style:italic;">TVA non applicable, art. 293 B du CGI</td>
        </tr>
        ` : ''}
      </tbody>
    </table>
    <div class="totals-total">
      <span class="totals-total-label">${isInvoice ? 'TOTAL TTC' : 'TOTAL HT'}</span>
      <span class="totals-total-value">${formatCurrency(doc.tva_applicable ? doc.total_ttc : doc.total_ht)}</span>
    </div>
  </div>

  ${doc.payment_conditions || profile.iban ? `
  <div class="notes-section">
    ${profile.iban && isInvoice ? `
    <div style="margin-bottom:16px;">
      <div class="notes-label">Coordonnées bancaires</div>
      <div class="notes-text">IBAN : ${profile.iban}</div>
      ${profile.stripe_payment_link ? `
      <div style="margin-top:12px;">
        <a href="${profile.stripe_payment_link}"
           style="display:inline-block; background:#635BFF; color:#fff; padding:10px 20px;
                  border-radius:6px; text-decoration:none; font-weight:600; font-size:13px;">
          Payer par carte (Stripe)
        </a>
      </div>` : ''}
      ${profile.paypal_me_link ? `
      <div style="margin-top:8px;">
        <a href="${profile.paypal_me_link}"
           style="display:inline-block; background:#003087; color:#fff; padding:10px 20px;
                  border-radius:6px; text-decoration:none; font-weight:600; font-size:13px;">
          Payer via PayPal
        </a>
      </div>` : ''}
    </div>
    ` : ''}
    ${doc.payment_conditions ? `
    <div>
      <div class="notes-label">Conditions de règlement</div>
      <div class="notes-text">${doc.payment_conditions}</div>
    </div>
    ` : ''}
    ${doc.notes ? `
    <div style="margin-top:16px;">
      <div class="notes-label">Notes</div>
      <div class="notes-text">${doc.notes}</div>
    </div>
    ` : ''}
  </div>
  ` : ''}

  <div class="footer">
    <div class="footer-text">
      ${profile.full_name} — SIRET ${profile.siret}${profile.tva_number ? ` — N° TVA ${profile.tva_number}` : ''}<br>
      ${profile.address}, ${profile.postal_code} ${profile.city}${profile.email ? ` — ${profile.email}` : ''}
    </div>
  </div>
</div>
</body>
</html>`
}

export async function exportDocumentPDF(doc: Document, profile: Profile): Promise<void> {
  try {
    const html = generateInvoiceHTML(doc, profile)
    const { uri } = await Print.printToFileAsync({ html, base64: false })

    const filename = `${doc.number.replace(/[^a-zA-Z0-9-_]/g, '_')}.pdf`

    const isAvailable = await Sharing.isAvailableAsync()
    if (isAvailable) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Partager ${filename}`,
        UTI: 'com.adobe.pdf',
      })
    } else {
      await Print.printAsync({ html })
    }
  } catch (error: any) {
    throw new Error(`Erreur export PDF : ${error.message}`)
  }
}

export async function printDocument(doc: Document, profile: Profile): Promise<void> {
  const html = generateInvoiceHTML(doc, profile)
  await Print.printAsync({ html })
}
