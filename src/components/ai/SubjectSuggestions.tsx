import React, { useEffect, useRef } from 'react'
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Animated } from 'react-native'
import { Feather } from '@expo/vector-icons'

interface SubjectSuggestionsProps {
  suggestions: string[]
  loading: boolean
  error: string | null
  onSelect: (subject: string) => void
  onDismiss: () => void
  onRetry: () => void
}

function SkeletonChip() {
  const anim = useRef(new Animated.Value(0.4)).current

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 600, useNativeDriver: true }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [])

  return (
    <Animated.View style={{
      height: 34,
      width: 160,
      backgroundColor: '#e5e7eb',
      borderRadius: 20,
      opacity: anim,
    }} />
  )
}

export function SubjectSuggestions({
  suggestions,
  loading,
  error,
  onSelect,
  onDismiss,
  onRetry,
}: SubjectSuggestionsProps) {
  return (
    <View style={{
      backgroundColor: '#f0f4ff',
      borderRadius: 12,
      padding: 12,
      marginTop: -8,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: '#c7d2fe',
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#4f46e5', letterSpacing: 0.5 }}>
            SUGGESTIONS IA
          </Text>
        </View>
        <TouchableOpacity onPress={onDismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Feather name="x" size={14} color="#6b7280" />
        </TouchableOpacity>
      </View>

      {loading && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <SkeletonChip />
            <SkeletonChip />
            <SkeletonChip />
          </View>
        </ScrollView>
      )}

      {error && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 12, color: '#ef4444', flex: 1 }}>Erreur de génération</Text>
          <TouchableOpacity onPress={onRetry}>
            <Text style={{ fontSize: 12, color: '#4f46e5', fontWeight: '600' }}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      )}

      {!loading && !error && suggestions.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {suggestions.map((s, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => onSelect(s)}
                activeOpacity={0.75}
                style={{
                  backgroundColor: '#fff',
                  borderRadius: 20,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderWidth: 1.5,
                  borderColor: '#c7d2fe',
                  maxWidth: 240,
                }}
              >
                <Text style={{ fontSize: 13, color: '#1a2744', fontWeight: '500' }} numberOfLines={1}>
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  )
}
