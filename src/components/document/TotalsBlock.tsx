import React from 'react'
import { View, Text } from 'react-native'
import { DocumentTotals } from '../../types'
import { formatCurrency } from '../../lib/document-utils'

interface TotalsBlockProps {
  totals: DocumentTotals
  tvaApplicable: boolean
  discountPercent: number
  isInvoice: boolean
}

export function TotalsBlock({ totals, tvaApplicable, discountPercent, isInvoice }: TotalsBlockProps) {
  return (
    <View style={{ marginTop: 8 }}>
      {discountPercent > 0 && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
          <Text style={{ fontSize: 14, color: '#6b7280' }}>Remise ({discountPercent}%)</Text>
          <Text style={{ fontSize: 14, color: '#dc2626' }}>- {formatCurrency(totals.total_discount)}</Text>
        </View>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
        <Text style={{ fontSize: 14, color: '#6b7280' }}>Total HT</Text>
        <Text style={{ fontSize: 14, color: '#111827', fontWeight: '600' }}>{formatCurrency(totals.total_ht)}</Text>
      </View>
      {tvaApplicable ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
          <Text style={{ fontSize: 14, color: '#6b7280' }}>TVA</Text>
          <Text style={{ fontSize: 14, color: '#111827' }}>{formatCurrency(totals.total_tva)}</Text>
        </View>
      ) : (
        <Text style={{ fontSize: 12, color: '#9ca3af', fontStyle: 'italic', paddingVertical: 4 }}>
          TVA non applicable, art. 293 B du CGI
        </Text>
      )}
      <View style={{
        backgroundColor: '#1a2744',
        borderRadius: 12,
        padding: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
      }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>
          {isInvoice ? (tvaApplicable ? 'TOTAL TTC' : 'TOTAL HT') : 'TOTAL DEVIS'}
        </Text>
        <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff' }}>
          {formatCurrency(tvaApplicable ? totals.total_ttc : totals.total_ht)}
        </Text>
      </View>
    </View>
  )
}
