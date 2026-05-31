import React, { useState, useRef } from 'react'
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  Animated,
  Platform,
} from 'react-native'
import { Feather } from '@expo/vector-icons'

const { width: SW, height: SH } = Dimensions.get('window')

interface Step {
  title: string
  description: string
  icon: keyof typeof Feather.glyphMap
  iconBg: string
  iconColor: string
  hint?: string
  bubbleAt: 'top' | 'center' | 'bottom'
  arrowAt?: 'top' | 'bottom' | null
}

const STEPS: Step[] = [
  {
    title: 'Créez votre première facture',
    description: 'Appuyez sur "Nouvelle facture" pour générer une facture professionnelle en quelques secondes.',
    icon: 'file-text',
    iconBg: '#d1fae5',
    iconColor: '#0F6E56',
    hint: 'Bouton visible ci-dessous',
    bubbleAt: 'top',
    arrowAt: 'bottom',
  },
  {
    title: 'Configurez votre profil',
    description: 'Onglet "Plus" → "Paramètres" : ajoutez votre SIRET, IBAN et informations légales pour des documents conformes.',
    icon: 'settings',
    iconBg: '#dbeafe',
    iconColor: '#185FA5',
    hint: 'Onglet "Plus" en bas à droite',
    bubbleAt: 'top',
    arrowAt: 'bottom',
  },
  {
    title: 'Gérez vos clients',
    description: 'Dans l\'onglet Clients, appuyez sur "+" pour créer un client. Vos factures et devis y seront automatiquement liés.',
    icon: 'users',
    iconBg: '#ede9fe',
    iconColor: '#7c3aed',
    bubbleAt: 'center',
    arrowAt: null,
  },
  {
    title: 'L\'IA rédige pour vous',
    description: 'Lors de la création d\'un document, appuyez sur "✨ Résumé IA" pour que l\'intelligence artificielle génère vos lignes automatiquement.',
    icon: 'zap',
    iconBg: '#fef3c7',
    iconColor: '#d97706',
    bubbleAt: 'center',
    arrowAt: null,
  },
  {
    title: 'Exportez en PDF',
    description: 'Depuis n\'importe quelle facture, appuyez sur "Exporter PDF" pour partager un document Factur-X conforme aux normes françaises.',
    icon: 'download',
    iconBg: '#fee2e2',
    iconColor: '#993C1D',
    bubbleAt: 'center',
    arrowAt: null,
  },
  {
    title: 'Votre comptable virtuel',
    description: 'Onglet "Plus" → "Expert IA" : posez vos questions sur la TVA, l\'URSSAF, la facturation... Disponible 24h/24.',
    icon: 'message-circle',
    iconBg: '#ede9fe',
    iconColor: '#7c3aed',
    hint: 'Onglet "Plus" en bas à droite',
    bubbleAt: 'bottom',
    arrowAt: 'bottom',
  },
]

interface Props {
  onComplete: () => void
}

export function AppTutorial({ onComplete }: Props) {
  const [stepIndex, setStepIndex] = useState(0)
  const fadeAnim = useRef(new Animated.Value(1)).current

  const step = STEPS[stepIndex]
  const isLast = stepIndex === STEPS.length - 1

  function goNext() {
    if (isLast) { onComplete(); return }
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start()
    setStepIndex(i => i + 1)
  }

  const bubbleTop =
    step.bubbleAt === 'top' ? SH * 0.08 :
    step.bubbleAt === 'center' ? SH * 0.28 :
    undefined

  const bubbleBottom =
    step.bubbleAt === 'bottom' ? SH * 0.14 : undefined

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)' }}>

        {/* Skip */}
        <TouchableOpacity
          onPress={onComplete}
          style={{
            position: 'absolute',
            top: Platform.OS === 'ios' ? 56 : 36,
            right: 20,
            paddingHorizontal: 14,
            paddingVertical: 7,
            backgroundColor: 'rgba(255,255,255,0.12)',
            borderRadius: 20,
            zIndex: 10,
          }}
        >
          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>Passer</Text>
        </TouchableOpacity>

        {/* Bubble */}
        <Animated.View style={{
          position: 'absolute',
          left: 20,
          right: 20,
          top: bubbleTop,
          bottom: bubbleBottom,
          opacity: fadeAnim,
          backgroundColor: '#fff',
          borderRadius: 20,
          padding: 24,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.25,
          shadowRadius: 20,
          elevation: 12,
        }}>
          {/* Step indicator dots */}
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 20, justifyContent: 'center' }}>
            {STEPS.map((_, i) => (
              <View key={i} style={{
                width: i === stepIndex ? 20 : 7,
                height: 7,
                borderRadius: 4,
                backgroundColor: i === stepIndex ? '#1a2744' : '#e5e7eb',
              }} />
            ))}
          </View>

          {/* Icon */}
          <View style={{ alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              backgroundColor: step.iconBg,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Feather name={step.icon} size={28} color={step.iconColor} />
            </View>
          </View>

          {/* Step counter */}
          <Text style={{ textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#9ca3af', letterSpacing: 1, marginBottom: 6 }}>
            ÉTAPE {stepIndex + 1} / {STEPS.length}
          </Text>

          {/* Title */}
          <Text style={{ textAlign: 'center', fontSize: 18, fontWeight: '800', color: '#1a2744', marginBottom: 10 }}>
            {step.title}
          </Text>

          {/* Description */}
          <Text style={{ textAlign: 'center', fontSize: 14, color: '#4b5563', lineHeight: 21, marginBottom: step.hint ? 12 : 24 }}>
            {step.description}
          </Text>

          {/* Location hint */}
          {step.hint && (
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              marginBottom: 24,
              backgroundColor: '#f8fafc',
              borderRadius: 10,
              paddingVertical: 8,
              paddingHorizontal: 12,
            }}>
              <Feather name="map-pin" size={13} color="#6b7280" />
              <Text style={{ fontSize: 12, color: '#6b7280', fontWeight: '500' }}>{step.hint}</Text>
            </View>
          )}

          {/* Action */}
          <TouchableOpacity
            onPress={goNext}
            style={{
              backgroundColor: '#1a2744',
              borderRadius: 12,
              paddingVertical: 14,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>
              {isLast ? 'Commencer ✓' : 'Suivant →'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Arrow indicator toward bottom tab bar */}
        {step.arrowAt === 'bottom' && (
          <View style={{
            position: 'absolute',
            bottom: 70,
            alignSelf: 'center',
            alignItems: 'center',
            gap: 4,
          }}>
            <Feather name="chevron-down" size={22} color="rgba(255,255,255,0.6)" />
            <Feather name="chevron-down" size={22} color="rgba(255,255,255,0.3)" />
          </View>
        )}
      </View>
    </Modal>
  )
}
