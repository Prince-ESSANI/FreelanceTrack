import React, { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Stack } from 'expo-router'
import { Feather } from '@expo/vector-icons'

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Comment créer ma première facture ?',
    a: 'Allez dans Factures → + → Sélectionnez un client → Ajoutez vos prestations → Créer et exporter PDF.',
  },
  {
    q: 'Quelle est la différence entre un devis et une facture ?',
    a: "Le devis est une proposition commerciale sans valeur légale de paiement. La facture est un document comptable obligatoire qui déclenche l'obligation de paiement.",
  },
  {
    q: 'Dois-je facturer la TVA ?',
    a: "En tant qu'auto-entrepreneur sous le régime de franchise en base (CA < 36 800€ pour services), vous êtes dispensé de TVA. Mention obligatoire : \"TVA non applicable, art. 293 B du CGI\".",
  },
  {
    q: 'Comment convertir un devis en facture ?',
    a: 'Ouvrez le devis → changez le statut en "Accepté" → le bouton "Convertir en facture" apparaît en bas.',
  },
  {
    q: 'Mes données sont-elles sécurisées ?',
    a: "Vos données sont chiffrées et stockées sur Supabase (infrastructure AWS). Seul vous avez accès à vos données grâce au Row Level Security.",
  },
  {
    q: 'Comment exporter toutes mes données (RGPD) ?',
    a: 'Paramètres → Plus → Exporter mes données (JSON).',
  },
]

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <TouchableOpacity
      onPress={() => setOpen(v => !v)}
      activeOpacity={0.8}
      style={{ backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 8, borderWidth: 1, borderColor: '#f0f0f0' }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: '#111827', lineHeight: 20 }}>{q}</Text>
        <Feather name={open ? 'chevron-up' : 'chevron-down'} size={18} color="#9ca3af" />
      </View>
      {open && (
        <Text style={{ fontSize: 13, color: '#6b7280', marginTop: 10, lineHeight: 20 }}>{a}</Text>
      )}
    </TouchableOpacity>
  )
}

export default function AideScreen() {
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <Stack.Screen options={{
        headerShown: true,
        title: 'Aide & FAQ',
        headerTintColor: '#1a2744',
        headerStyle: { backgroundColor: '#fff' },
        headerShadowVisible: false,
        gestureEnabled: true,
      }} />

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: '#eff6ff', borderRadius: 14, padding: 16, marginBottom: 20, flexDirection: 'row', gap: 12 }}>
          <Text style={{ fontSize: 24 }}>💡</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e40af', marginBottom: 4 }}>Besoin d'aide personnalisée ?</Text>
            <Text style={{ fontSize: 13, color: '#3b82f6', lineHeight: 18 }}>
              Utilisez ExpertIA pour poser vos questions fiscales et comptables, disponible 24/7 dans l'onglet Plus.
            </Text>
          </View>
        </View>

        <Text style={{ fontSize: 13, fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>
          Questions fréquentes
        </Text>
        {FAQ.map((item, i) => <FAQItem key={i} q={item.q} a={item.a} />)}

        <View style={{ marginTop: 12, backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#f0f0f0' }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 4 }}>Version</Text>
          <Text style={{ fontSize: 13, color: '#9ca3af' }}>FreelanceTrack 1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
