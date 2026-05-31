import React from 'react'
import { View, Text } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { Button } from './Button'

interface EmptyStateProps {
  icon: keyof typeof Feather.glyphMap
  title: string
  description: string
  action?: { label: string; onPress: () => void }
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <View style={{
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
      paddingVertical: 64,
    }}>
      <View style={{
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: '#f0f4ff',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
      }}>
        <Feather name={icon} size={32} color="#1a2744" />
      </View>
      <Text style={{ fontSize: 18, fontWeight: '700', color: '#111827', textAlign: 'center', marginBottom: 8 }}>
        {title}
      </Text>
      <Text style={{ fontSize: 14, color: '#6b7280', textAlign: 'center', lineHeight: 20, marginBottom: 24 }}>
        {description}
      </Text>
      {action && <Button title={action.label} onPress={action.onPress} />}
    </View>
  )
}
