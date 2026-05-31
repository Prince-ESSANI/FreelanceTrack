import React from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { Document } from '../../types'
import { formatCurrency } from '../../lib/document-utils'
import { StatusBadge } from '../ui/Badge'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface DocumentCardProps {
  document: Document
  onPress: () => void
}

export function DocumentCard({ document: doc, onPress }: DocumentCardProps) {
  const formattedDate = doc.issue_date
    ? format(new Date(doc.issue_date), 'd MMM yyyy', { locale: fr })
    : '—'

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#f0f0f0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#1a2744', marginBottom: 2 }}>
            {doc.number}
          </Text>
          <Text style={{ fontSize: 13, color: '#6b7280' }}>
            {doc.client?.name ?? 'Client non renseigné'}
          </Text>
          {doc.subject ? (
            <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }} numberOfLines={1}>
              {doc.subject}
            </Text>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <StatusBadge status={doc.status} />
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#111827' }}>
            {formatCurrency(doc.tva_applicable ? doc.total_ttc : doc.total_ht)}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Feather name="calendar" size={12} color="#9ca3af" />
        <Text style={{ fontSize: 12, color: '#9ca3af' }}>{formattedDate}</Text>
        {doc.due_date && (
          <>
            <Text style={{ fontSize: 12, color: '#9ca3af', marginLeft: 8 }}>·</Text>
            <Feather name="clock" size={12} color="#9ca3af" style={{ marginLeft: 8 }} />
            <Text style={{ fontSize: 12, color: '#9ca3af' }}>
              Échéance {format(new Date(doc.due_date), 'd MMM', { locale: fr })}
            </Text>
          </>
        )}
      </View>
    </TouchableOpacity>
  )
}
