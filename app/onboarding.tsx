import React, { useState, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Animated,
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'

const { width } = Dimensions.get('window')

const SLIDES = [
  {
    emoji: '🧾',
    title: 'Factures professionnelles\nen 30 secondes',
    description: 'Créez des devis et factures conformes à la loi française, exportez en PDF, envoyez à vos clients.',
  },
  {
    emoji: '🤖',
    title: 'L\'IA travaille pour vous',
    description: 'Suggestions de prestations, relances intelligentes, bilan mensuel automatique.',
  },
  {
    emoji: '💼',
    title: 'Expert comptable virtuel 24/7',
    description: 'Posez toutes vos questions fiscales et comptables à ExpertIA, disponible à toute heure.',
  },
]

export default function OnboardingScreen() {
  const [current, setCurrent] = useState(0)
  const scrollRef = useRef<ScrollView>(null)

  async function next() {
    if (current < SLIDES.length - 1) {
      const next = current + 1
      setCurrent(next)
      scrollRef.current?.scrollTo({ x: next * width, animated: true })
    } else {
      await AsyncStorage.setItem('onboarding_done', 'true')
      router.replace('/(auth)/login')
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#1a2744' }}>
      <StatusBar style="light" />
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        style={{ flex: 1 }}
      >
        {SLIDES.map((slide, i) => (
          <View key={i} style={{ width, flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
            <Text style={{ fontSize: 80, marginBottom: 32 }}>{slide.emoji}</Text>
            <Text style={{ fontSize: 26, fontWeight: '800', color: '#fff', textAlign: 'center', lineHeight: 34, marginBottom: 20 }}>
              {slide.title}
            </Text>
            <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.75)', textAlign: 'center', lineHeight: 24 }}>
              {slide.description}
            </Text>
          </View>
        ))}
      </ScrollView>

      {/* Progress dots */}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 32 }}>
        {SLIDES.map((_, i) => (
          <View key={i} style={{
            width: i === current ? 24 : 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: i === current ? '#fff' : 'rgba(255,255,255,0.3)',
          }} />
        ))}
      </View>

      <TouchableOpacity
        onPress={next}
        style={{
          marginHorizontal: 40,
          marginBottom: 50,
          backgroundColor: '#fff',
          borderRadius: 14,
          paddingVertical: 16,
          alignItems: 'center',
        }}
      >
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1a2744' }}>
          {current < SLIDES.length - 1 ? 'Suivant' : 'Commencer'}
        </Text>
      </TouchableOpacity>
    </View>
  )
}
