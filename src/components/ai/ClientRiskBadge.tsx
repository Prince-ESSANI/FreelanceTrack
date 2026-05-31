import React from 'react'
import { View, Text } from 'react-native'
import { Feather } from '@expo/vector-icons'

interface ClientRiskBadgeProps {
  score: number
  label: string
  explanation?: string
  color: 'green' | 'blue' | 'amber' | 'orange' | 'red'
  size?: 'sm' | 'md'
}

const COLOR_MAP = {
  green:  { bg: '#d1fae5', text: '#059669', dot: '#059669' },
  blue:   { bg: '#dbeafe', text: '#2563eb', dot: '#2563eb' },
  amber:  { bg: '#fef3c7', text: '#d97706', dot: '#d97706' },
  orange: { bg: '#ffedd5', text: '#ea580c', dot: '#ea580c' },
  red:    { bg: '#fee2e2', text: '#dc2626', dot: '#dc2626' },
}

const SCORE_ICONS: Record<number, keyof typeof Feather.glyphMap> = {
  1: 'check-circle',
  2: 'thumbs-up',
  3: 'minus-circle',
  4: 'alert-circle',
  5: 'x-circle',
}

export function ClientRiskBadge({ score, label, explanation, color, size = 'sm' }: ClientRiskBadgeProps) {
  const c = COLOR_MAP[color] ?? COLOR_MAP.amber
  const icon = SCORE_ICONS[score] ?? 'circle'

  if (size === 'sm') {
    return (
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: c.bg,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 20,
        gap: 4,
        alignSelf: 'flex-start',
      }}>
        <Feather name={icon} size={12} color={c.text} />
        <Text style={{ fontSize: 11, fontWeight: '700', color: c.text }}>
          {label}
        </Text>
      </View>
    )
  }

  return (
    <View style={{
      backgroundColor: c.bg,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: c.text + '30',
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: explanation ? 6 : 0 }}>
        <View style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: c.text + '20',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Feather name={icon} size={18} color={c.text} />
        </View>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: c.text, opacity: 0.7 }}>Score de risque IA</Text>
            <Text style={{ fontSize: 10, color: c.text, opacity: 0.5 }}>· {score}/5</Text>
          </View>
          <Text style={{ fontSize: 16, fontWeight: '800', color: c.text }}>{label}</Text>
        </View>
      </View>
      {explanation && (
        <Text style={{ fontSize: 12, color: c.text, opacity: 0.85, lineHeight: 17 }}>
          {explanation}
        </Text>
      )}
    </View>
  )
}
