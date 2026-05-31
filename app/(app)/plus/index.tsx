import React from 'react'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Feather } from '@expo/vector-icons'

const ITEMS = [
  { icon: 'users' as const,         label: 'Clients',          sub: 'Gérer votre carnet de contacts',   route: '/(app)/clients',     color: '#1a2744' },
  { icon: 'cpu' as const,           label: 'ExpertIA 💼',      sub: 'Votre expert-comptable virtuel 24/7', route: '/(app)/expert-ia', color: '#7c3aed', badge: 'PRO' },
  { icon: 'help-circle' as const,   label: 'Aide & FAQ',       sub: 'Questions fréquentes',              route: '/(app)/aide',        color: '#0F6E56' },
  { icon: 'settings' as const,      label: 'Paramètres',       sub: 'Profil, TVA, conformité',           route: '/(app)/parametres',  color: '#6b7280' },
]

export default function PlusScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <View style={{
        paddingHorizontal: 20, paddingVertical: 16,
        backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
      }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: '#1a2744' }}>Plus</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        {ITEMS.map(item => (
          <TouchableOpacity
            key={item.route}
            onPress={() => router.push(item.route as any)}
            activeOpacity={0.75}
            style={{
              backgroundColor: '#fff', borderRadius: 16, padding: 16,
              marginBottom: 10, flexDirection: 'row', alignItems: 'center',
              borderWidth: 1, borderColor: '#f0f0f0', gap: 14,
            }}
          >
            <View style={{
              width: 44, height: 44, borderRadius: 12,
              backgroundColor: item.color + '18',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Feather name={item.icon} size={22} color={item.color} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#111827' }}>{item.label}</Text>
                {item.badge && (
                  <View style={{ backgroundColor: '#7c3aed', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#fff' }}>{item.badge}</Text>
                  </View>
                )}
              </View>
              <Text style={{ fontSize: 13, color: '#9ca3af', marginTop: 2 }}>{item.sub}</Text>
            </View>
            <Feather name="chevron-right" size={18} color="#d1d5db" />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  )
}
