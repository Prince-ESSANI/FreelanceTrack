import React from 'react'
import { View, Text } from 'react-native'
import { STATUS_COLORS, STATUS_LABELS } from '../../lib/document-utils'

const BG: Record<string, string> = {
  draft:     '#f3f4f6',
  sent:      '#dbeafe',
  paid:      '#d1fae5',
  overdue:   '#fee2e2',
  cancelled: '#f3f4f6',
  accepted:  '#d1fae5',
  rejected:  '#fee2e2',
  expired:   '#f3f4f6',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <View style={{
      backgroundColor: BG[status] ?? '#f3f4f6',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
      alignSelf: 'flex-start',
    }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color: STATUS_COLORS[status] ?? '#888' }}>
        {STATUS_LABELS[status] ?? status}
      </Text>
    </View>
  )
}
