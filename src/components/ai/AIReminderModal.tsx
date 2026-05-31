import React, { useEffect, useRef } from 'react'
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
  Animated,
} from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { Feather } from '@expo/vector-icons'
import { ReminderResult } from '../../hooks/useAI'

interface AIReminderModalProps {
  visible: boolean
  loading: boolean
  result: ReminderResult | null
  error: string | null
  clientEmail?: string | null
  onClose: () => void
  onRetry: () => void
}

const URGENCY_CONFIG = {
  low:    { bg: '#d1fae5', text: '#059669', label: 'Rappel amical' },
  medium: { bg: '#fef3c7', text: '#d97706', label: 'Relance ferme' },
  high:   { bg: '#fee2e2', text: '#dc2626', label: 'Mise en demeure' },
}

function SparkleAnimation() {
  const scale = useRef(new Animated.Value(0.8)).current
  const opacity = useRef(new Animated.Value(0.6)).current

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.15, duration: 800, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 0.8, duration: 800, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.5, duration: 800, useNativeDriver: true }),
        ]),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [])

  return (
    <Animated.View style={{ transform: [{ scale }], opacity }}>
      <Feather name="zap" size={40} color="#7c3aed" />
    </Animated.View>
  )
}

export function AIReminderModal({
  visible,
  loading,
  result,
  error,
  clientEmail,
  onClose,
  onRetry,
}: AIReminderModalProps) {
  const urgency = result?.urgency ?? 'low'
  const uc = URGENCY_CONFIG[urgency] ?? URGENCY_CONFIG.low

  async function handleCopy() {
    if (!result) return
    const fullText = `Objet : ${result.subject}\n\n${result.body}`
    await Clipboard.setStringAsync(fullText)
    Alert.alert('Copié !', 'Le texte a été copié dans le presse-papiers.')
  }

  async function handleOpenMail() {
    if (!result) return
    const subject = encodeURIComponent(result.subject)
    const body = encodeURIComponent(result.body)
    const to = clientEmail ?? ''
    const url = `mailto:${to}?subject=${subject}&body=${body}`
    const canOpen = await Linking.canOpenURL(url)
    if (canOpen) {
      await Linking.openURL(url)
    } else {
      Alert.alert('Erreur', 'Impossible d\'ouvrir l\'application mail.')
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 20,
          paddingVertical: 16,
          borderBottomWidth: 1,
          borderBottomColor: '#f0f0f0',
        }}>
          <View style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: '#ede9fe',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 10,
          }}>
            <Feather name="mail" size={18} color="#7c3aed" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1a2744' }}>
              Relance IA générée
            </Text>
            {result && (
              <View style={{
                backgroundColor: uc.bg,
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 10,
                alignSelf: 'flex-start',
                marginTop: 3,
              }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: uc.text }}>
                  {uc.label.toUpperCase()}
                </Text>
              </View>
            )}
          </View>
          <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
            <Feather name="x" size={20} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        {/* Content */}
        {loading && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
            <SparkleAnimation />
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#1a2744' }}>
              Rédaction en cours...
            </Text>
            <Text style={{ fontSize: 13, color: '#9ca3af', textAlign: 'center', paddingHorizontal: 40 }}>
              L'IA rédige une relance personnalisée selon le contexte de la facture
            </Text>
          </View>
        )}

        {error && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
            <Feather name="alert-circle" size={40} color="#ef4444" style={{ marginBottom: 16 }} />
            <Text style={{ fontSize: 15, fontWeight: '600', color: '#111827', marginBottom: 8, textAlign: 'center' }}>
              Génération échouée
            </Text>
            <Text style={{ fontSize: 13, color: '#6b7280', marginBottom: 24, textAlign: 'center' }}>
              {error}
            </Text>
            <TouchableOpacity
              onPress={onRetry}
              style={{
                backgroundColor: '#7c3aed',
                paddingHorizontal: 24,
                paddingVertical: 12,
                borderRadius: 10,
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '600', fontSize: 15 }}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && result && (
          <>
            <ScrollView
              contentContainerStyle={{ padding: 20 }}
              showsVerticalScrollIndicator={false}
            >
              {/* Subject */}
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>
                  Objet
                </Text>
                <View style={{
                  backgroundColor: '#f8fafc',
                  borderRadius: 10,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#e5e7eb',
                  flexDirection: 'row',
                  alignItems: 'center',
                }}>
                  <Text style={{ flex: 1, fontSize: 14, color: '#111827', fontWeight: '500' }}>
                    {result.subject}
                  </Text>
                  <TouchableOpacity
                    onPress={async () => {
                      await Clipboard.setStringAsync(result.subject)
                      Alert.alert('Copié', 'Objet copié.')
                    }}
                    style={{ padding: 4 }}
                  >
                    <Feather name="copy" size={16} color="#9ca3af" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Body */}
              <View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>
                  Corps de l'email
                </Text>
                <View style={{
                  backgroundColor: '#f8fafc',
                  borderRadius: 10,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: '#e5e7eb',
                }}>
                  <Text style={{ fontSize: 13, color: '#374151', lineHeight: 20, fontFamily: 'monospace' }}>
                    {result.body}
                  </Text>
                </View>
              </View>
            </ScrollView>

            {/* Footer */}
            <View style={{
              padding: 20,
              borderTopWidth: 1,
              borderTopColor: '#f0f0f0',
              gap: 10,
            }}>
              <TouchableOpacity
                onPress={handleOpenMail}
                style={{
                  backgroundColor: '#1a2744',
                  borderRadius: 12,
                  paddingVertical: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <Feather name="send" size={16} color="#fff" />
                <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600' }}>
                  Ouvrir dans Mail
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCopy}
                style={{
                  backgroundColor: '#f0f4ff',
                  borderRadius: 12,
                  paddingVertical: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  borderWidth: 1,
                  borderColor: '#c7d2fe',
                }}
              >
                <Feather name="copy" size={16} color="#1a2744" />
                <Text style={{ color: '#1a2744', fontSize: 15, fontWeight: '600' }}>
                  Copier le texte
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </Modal>
  )
}
