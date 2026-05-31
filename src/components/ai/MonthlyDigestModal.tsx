import React from 'react'
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
} from 'react-native'
import { Feather } from '@expo/vector-icons'
import { DigestResult } from '../../hooks/useAI'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface MonthlyDigestModalProps {
  visible: boolean
  result: DigestResult
  monthLabel: string
  onClose: () => void
}

const SCORE_COLORS: Record<number, { bg: string; text: string }> = {
  1:  { bg: '#fee2e2', text: '#dc2626' },
  2:  { bg: '#fee2e2', text: '#dc2626' },
  3:  { bg: '#ffedd5', text: '#ea580c' },
  4:  { bg: '#fef3c7', text: '#d97706' },
  5:  { bg: '#fef3c7', text: '#d97706' },
  6:  { bg: '#f0fdf4', text: '#16a34a' },
  7:  { bg: '#d1fae5', text: '#059669' },
  8:  { bg: '#d1fae5', text: '#059669' },
  9:  { bg: '#d1fae5', text: '#059669' },
  10: { bg: '#d1fae5', text: '#059669' },
}

const LABEL_COLORS: Record<string, { bg: string; text: string }> = {
  'Excellent': { bg: '#d1fae5', text: '#059669' },
  'Bon':       { bg: '#dbeafe', text: '#2563eb' },
  'Moyen':     { bg: '#fef3c7', text: '#d97706' },
  'Difficile': { bg: '#fee2e2', text: '#dc2626' },
}

export function MonthlyDigestModal({ visible, result, monthLabel, onClose }: MonthlyDigestModalProps) {
  const scoreColor = SCORE_COLORS[result.score] ?? SCORE_COLORS[5]
  const labelColor = LABEL_COLORS[result.score_label] ?? LABEL_COLORS['Moyen']

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 20,
          paddingVertical: 16,
          backgroundColor: '#fff',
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
            <Feather name="bar-chart-2" size={18} color="#7c3aed" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1a2744' }}>
              Bilan mensuel
            </Text>
            <Text style={{ fontSize: 12, color: '#9ca3af' }}>{monthLabel}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
            <Feather name="x" size={20} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Score hero */}
          <View style={{
            backgroundColor: '#fff',
            borderRadius: 16,
            padding: 20,
            marginBottom: 16,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#f0f0f0',
          }}>
            <View style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: scoreColor.bg,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}>
              <Text style={{ fontSize: 28, fontWeight: '800', color: scoreColor.text }}>
                {result.score}
              </Text>
            </View>
            <View style={{
              backgroundColor: labelColor.bg,
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 20,
              marginBottom: 8,
            }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: labelColor.text }}>
                {result.score_label}
              </Text>
            </View>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1a2744', textAlign: 'center' }}>
              {result.title}
            </Text>
          </View>

          {/* Performance */}
          <DigestSection
            emoji="📈"
            title="Performance"
            content={result.performance}
            color="#dbeafe"
            textColor="#1e40af"
          />

          {/* Attention */}
          <DigestSection
            emoji="⚠️"
            title="Points d'attention"
            content={result.attention}
            color="#fef3c7"
            textColor="#92400e"
          />

          {/* Conseil */}
          <DigestSection
            emoji="💡"
            title="Conseil pour le prochain mois"
            content={result.conseil}
            color="#d1fae5"
            textColor="#065f46"
          />

          {/* Footer */}
          <View style={{ marginTop: 8, alignItems: 'center' }}>
            <Text style={{ fontSize: 11, color: '#9ca3af' }}>
              Généré par IA · DeepSeek · {format(new Date(), 'd MMMM yyyy', { locale: fr })}
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  )
}

function DigestSection({
  emoji,
  title,
  content,
  color,
  textColor,
}: {
  emoji: string
  title: string
  content: string
  color: string
  textColor: string
}) {
  return (
    <View style={{
      backgroundColor: '#fff',
      borderRadius: 14,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: '#f0f0f0',
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <View style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          backgroundColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Text style={{ fontSize: 16 }}>{emoji}</Text>
        </View>
        <Text style={{ fontSize: 14, fontWeight: '700', color: '#1a2744' }}>{title}</Text>
      </View>
      <Text style={{ fontSize: 14, color: '#374151', lineHeight: 21 }}>{content}</Text>
    </View>
  )
}
