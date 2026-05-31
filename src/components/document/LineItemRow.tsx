import React from 'react'
import { View, Text, TextInput, TouchableOpacity } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { LineItem } from '../../types'
import { formatCurrency } from '../../lib/document-utils'

interface LineItemRowProps {
  item: LineItem
  onChange: (updates: Partial<LineItem>) => void
  onDelete: () => void
  tvaApplicable: boolean
  errors?: { description?: boolean; price?: boolean }
}

export function LineItemRow({ item, onChange, onDelete, tvaApplicable, errors }: LineItemRowProps) {
  const total = item.quantity * item.unit_price
  const descError = !!errors?.description
  const priceError = !!errors?.price

  return (
    <View style={{
      backgroundColor: descError ? '#fef2f2' : '#f8fafc',
      borderRadius: 12,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1.5,
      borderColor: descError ? '#ef4444' : '#e5e7eb',
    }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: descError ? 4 : 10 }}>
        <TextInput
          value={item.description}
          onChangeText={t => onChange({ description: t })}
          placeholder="Description de la prestation..."
          placeholderTextColor={descError ? '#f87171' : '#9ca3af'}
          multiline
          style={{ flex: 1, fontSize: 14, color: '#111827', fontWeight: '500', lineHeight: 20 }}
        />
        <TouchableOpacity onPress={onDelete} style={{ padding: 4, marginLeft: 8 }}>
          <Feather name="trash-2" size={16} color="#ef4444" />
        </TouchableOpacity>
      </View>
      {descError && (
        <Text style={{ fontSize: 11, color: '#ef4444', marginBottom: 8 }}>Description requise</Text>
      )}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, color: '#6b7280', marginBottom: 4 }}>Quantité</Text>
          <TextInput
            value={String(item.quantity)}
            onChangeText={t => onChange({ quantity: parseFloat(t) || 0 })}
            keyboardType="decimal-pad"
            style={{
              borderWidth: 1,
              borderColor: '#e5e7eb',
              borderRadius: 8,
              padding: 8,
              fontSize: 14,
              color: '#111827',
              backgroundColor: '#fff',
              textAlign: 'center',
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, color: '#6b7280', marginBottom: 4 }}>Unité</Text>
          <TextInput
            value={item.unit}
            onChangeText={t => onChange({ unit: t })}
            placeholder="prestation"
            style={{
              borderWidth: 1,
              borderColor: '#e5e7eb',
              borderRadius: 8,
              padding: 8,
              fontSize: 14,
              color: '#111827',
              backgroundColor: '#fff',
            }}
          />
        </View>
        <View style={{ flex: 1.5 }}>
          <Text style={{ fontSize: 11, color: priceError ? '#ef4444' : '#6b7280', marginBottom: 4 }}>Prix HT (€)</Text>
          <TextInput
            value={String(item.unit_price)}
            onChangeText={t => onChange({ unit_price: parseFloat(t) || 0 })}
            keyboardType="decimal-pad"
            style={{
              borderWidth: 1,
              borderColor: priceError ? '#ef4444' : '#e5e7eb',
              borderRadius: 8,
              padding: 8,
              fontSize: 14,
              color: '#111827',
              backgroundColor: '#fff',
              textAlign: 'right',
            }}
          />
        </View>
        {tvaApplicable && (
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: '#6b7280', marginBottom: 4 }}>TVA %</Text>
            <TextInput
              value={String(item.tva_rate)}
              onChangeText={t => onChange({ tva_rate: parseFloat(t) || 0 })}
              keyboardType="decimal-pad"
              style={{
                borderWidth: 1,
                borderColor: '#e5e7eb',
                borderRadius: 8,
                padding: 8,
                fontSize: 14,
                color: '#111827',
                backgroundColor: '#fff',
                textAlign: 'center',
              }}
            />
          </View>
        )}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 }}>
        <Text style={{ fontSize: 13, color: '#6b7280' }}>Total HT : </Text>
        <Text style={{ fontSize: 13, fontWeight: '700', color: '#1a2744' }}>{formatCurrency(total)}</Text>
      </View>
    </View>
  )
}
