import React, { useCallback, useRef, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Modal,
  Animated,
  Dimensions,
} from 'react-native'
import { Feather } from '@expo/vector-icons'
import { LineSuggestion } from '../../hooks/useAI'
import { formatCurrency } from '../../lib/document-utils'

interface AISuggestLinesSheetProps {
  visible: boolean
  loading: boolean
  suggestions: LineSuggestion[]
  error: string | null
  onClose: () => void
  onInsert: (suggestion: LineSuggestion) => void
  onRetry: () => void
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window')

function SkeletonCard() {
  const anim = useRef(new Animated.Value(0.4)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [])

  return (
    <Animated.View style={{
      backgroundColor: '#f3f4f6',
      borderRadius: 12,
      padding: 14,
      marginBottom: 10,
      height: 76,
      opacity: anim,
    }} />
  )
}

export function AISuggestLinesSheet({
  visible,
  loading,
  suggestions,
  error,
  onClose,
  onInsert,
  onRetry,
}: AISuggestLinesSheetProps) {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 80,
        friction: 12,
      }).start()
    } else {
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 200,
        useNativeDriver: true,
      }).start()
    }
  }, [visible])

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <TouchableOpacity
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }}
        activeOpacity={1}
        onPress={onClose}
      />
      <Animated.View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: '#fff',
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          paddingBottom: 34,
          transform: [{ translateY: slideAnim }],
          maxHeight: SCREEN_HEIGHT * 0.75,
        }}
      >
        {/* Handle */}
        <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 4 }}>
          <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: '#e5e7eb' }} />
        </View>

        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 20,
          paddingVertical: 14,
          borderBottomWidth: 1,
          borderBottomColor: '#f0f0f0',
        }}>
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            backgroundColor: '#ede9fe',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 10,
          }}>
            <Feather name="zap" size={16} color="#7c3aed" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1a2744' }}>
              Suggestions IA
            </Text>
            <Text style={{ fontSize: 12, color: '#9ca3af' }}>
              Tap pour insérer une prestation
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
            <Feather name="x" size={20} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20 }}
          showsVerticalScrollIndicator={false}
        >
          {loading && (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          )}

          {error && (
            <View style={{ alignItems: 'center', paddingVertical: 32 }}>
              <Feather name="alert-circle" size={32} color="#ef4444" style={{ marginBottom: 12 }} />
              <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 16, textAlign: 'center' }}>
                Impossible de générer les suggestions.
              </Text>
              <TouchableOpacity
                onPress={onRetry}
                style={{
                  backgroundColor: '#7c3aed',
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                  borderRadius: 10,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>Réessayer</Text>
              </TouchableOpacity>
            </View>
          )}

          {!loading && !error && suggestions.map((s, i) => (
            <View
              key={i}
              style={{
                backgroundColor: '#fafafa',
                borderRadius: 12,
                padding: 14,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: '#e5e7eb',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 4 }}>
                  <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: '#111827' }}>
                    {s.description}
                  </Text>
                  <View style={{
                    backgroundColor: '#ede9fe',
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                    borderRadius: 6,
                  }}>
                    <Text style={{ fontSize: 9, fontWeight: '800', color: '#7c3aed', letterSpacing: 0.5 }}>
                      IA
                    </Text>
                  </View>
                </View>
                <Text style={{ fontSize: 12, color: '#6b7280' }}>
                  {s.quantity} {s.unit} × {formatCurrency(s.unit_price)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => onInsert(s)}
                activeOpacity={0.75}
                style={{
                  backgroundColor: '#1a2744',
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 8,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: '#fff' }}>Insérer</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      </Animated.View>
    </Modal>
  )
}
