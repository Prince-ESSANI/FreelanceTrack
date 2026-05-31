import React from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { router } from 'expo-router'

interface ScreenHeaderProps {
  title: string
  subtitle?: string
  showBack?: boolean
  rightAction?: { icon: keyof typeof Feather.glyphMap; onPress: () => void }
}

export function ScreenHeader({ title, subtitle, showBack = false, rightAction }: ScreenHeaderProps) {
  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      backgroundColor: '#fff',
      borderBottomWidth: 1,
      borderBottomColor: '#f0f0f0',
    }}>
      {showBack && (
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12, padding: 4 }}>
          <Feather name="arrow-left" size={22} color="#1a2744" />
        </TouchableOpacity>
      )}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: '#1a2744' }}>{title}</Text>
        {subtitle && <Text style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{subtitle}</Text>}
      </View>
      {rightAction && (
        <TouchableOpacity onPress={rightAction.onPress} style={{ padding: 4 }}>
          <Feather name={rightAction.icon} size={22} color="#1a2744" />
        </TouchableOpacity>
      )}
    </View>
  )
}
