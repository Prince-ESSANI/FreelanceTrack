import React, { useMemo, useCallback, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useFocusEffect } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useProfile } from '../../src/hooks/useProfile'
import { useDocuments } from '../../src/hooks/useDocuments'
import { DocumentCard } from '../../src/components/document/DocumentCard'
import { Button } from '../../src/components/ui/Button'
import { formatCurrency } from '../../src/lib/document-utils'
import { MonthlyDigestCard } from '../../src/components/ai/MonthlyDigestCard'
import { AppTutorial } from '../../src/components/onboarding/AppTutorial'

export default function DashboardScreen() {
  const { profile, loading: profileLoading, silentRefetch: refetchProfile } = useProfile()
  const { documents: invoices, loading: invoicesLoading, refetch } = useDocuments('invoice')
  const { documents: quotes } = useDocuments('quote')

  const [refreshing, setRefreshing] = useState(false)
  const [showTutorial, setShowTutorial] = useState(false)

  useFocusEffect(
    useCallback(() => {
      refetchProfile()
      AsyncStorage.getItem('tutorial_done').then(done => {
        if (!done) setShowTutorial(true)
      })
    }, [])
  )

  const stats = useMemo(() => {
    const today = new Date()
    const currentMonth = today.getMonth()
    const currentYear = today.getFullYear()

    const paidThisMonth = invoices
      .filter(inv => {
        const d = new Date(inv.issue_date)
        return inv.status === 'paid' && d.getMonth() === currentMonth && d.getFullYear() === currentYear
      })
      .reduce((sum, inv) => sum + (inv.tva_applicable ? inv.total_ttc : inv.total_ht), 0)

    const unpaidAmount = invoices
      .filter(inv => inv.status === 'sent' || inv.status === 'overdue')
      .reduce((sum, inv) => sum + (inv.tva_applicable ? inv.total_ttc : inv.total_ht), 0)

    const pendingQuotes = quotes.filter(q => q.status === 'sent').length
    const acceptedQuotes = quotes.filter(q => q.status === 'accepted').length
    const totalQuotes = quotes.filter(q => q.status !== 'draft').length
    const conversionRate = totalQuotes > 0 ? Math.round((acceptedQuotes / totalQuotes) * 100) : 0

    return { paidThisMonth, unpaidAmount, pendingQuotes, conversionRate }
  }, [invoices, quotes])

  const recentInvoices = invoices.slice(0, 5)
  const profileIncomplete = profile != null && (
    !profile.full_name || !profile.siret || !profile.address ||
    !profile.city || !profile.postal_code || !profile.email
  )

  async function onRefresh() {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }

  const greeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Bonjour'
    if (hour < 18) return 'Bon après-midi'
    return 'Bonsoir'
  }

  const firstName = profile?.full_name?.split(' ')[0] ?? ''

  if (profileLoading || invoicesLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#1a2744" />
      </SafeAreaView>
    )
  }

  function completeTutorial() {
    AsyncStorage.setItem('tutorial_done', 'true')
    setShowTutorial(false)
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      {showTutorial && <AppTutorial onComplete={completeTutorial} />}
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#1a2744' }}>
            {greeting()}{firstName ? `, ${firstName}` : ''} 👋
          </Text>
          <Text style={{ fontSize: 14, color: '#6b7280', marginTop: 4 }}>
            Voici votre activité du moment
          </Text>
        </View>

        {/* Alert profil incomplet */}
        {profileIncomplete && (
          <TouchableOpacity
            onPress={() => router.push('/(app)/parametres')}
            style={{
              backgroundColor: '#fef3c7',
              borderRadius: 12,
              padding: 14,
              marginBottom: 20,
              flexDirection: 'row',
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#fde68a',
              gap: 10,
            }}
          >
            <Feather name="alert-triangle" size={18} color="#d97706" />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#92400e' }}>
                Profil incomplet
              </Text>
              <Text style={{ fontSize: 12, color: '#92400e', marginTop: 2 }}>
                Ajoutez votre SIRET pour créer des documents conformes → Paramètres
              </Text>
            </View>
            <Feather name="chevron-right" size={16} color="#d97706" />
          </TouchableOpacity>
        )}

        {/* Métriques */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
          <View style={{ flex: 1 }}>
            <MetricCard
              label="Revenus du mois"
              value={formatCurrency(stats.paidThisMonth)}
              icon="trending-up"
              color="#0F6E56"
              bg="#d1fae5"
            />
          </View>
          <View style={{ flex: 1 }}>
            <MetricCard
              label="Impayés"
              value={formatCurrency(stats.unpaidAmount)}
              icon="alert-circle"
              color="#993C1D"
              bg="#fee2e2"
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 28 }}>
          <View style={{ flex: 1 }}>
            <MetricCard
              label="Devis en attente"
              value={String(stats.pendingQuotes)}
              icon="clock"
              color="#185FA5"
              bg="#dbeafe"
            />
          </View>
          <View style={{ flex: 1 }}>
            <MetricCard
              label="Taux conversion"
              value={`${stats.conversionRate}%`}
              icon="bar-chart-2"
              color="#7c3aed"
              bg="#ede9fe"
            />
          </View>
        </View>

        {/* Boutons rapides */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 28 }}>
          <View style={{ flex: 1 }}>
            <Button
              title="Nouvelle facture"
              onPress={() => router.push('/(app)/factures/new')}
              icon={<Feather name="plus" size={16} color="#fff" />}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title="Nouveau devis"
              onPress={() => router.push('/(app)/devis/new')}
              variant="secondary"
              icon={<Feather name="plus" size={16} color="#1a2744" />}
            />
          </View>
        </View>

        {/* Bilan mensuel IA */}
        <MonthlyDigestCard invoices={invoices} quotes={quotes} />

        {/* Dernières factures */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: '#1a2744' }}>
            Dernières factures
          </Text>
          <TouchableOpacity onPress={() => router.push('/(app)/factures')}>
            <Text style={{ fontSize: 13, color: '#1a2744', fontWeight: '600' }}>Voir tout →</Text>
          </TouchableOpacity>
        </View>

        {recentInvoices.length === 0 ? (
          <View style={{
            backgroundColor: '#fff',
            borderRadius: 14,
            padding: 24,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#f0f0f0',
          }}>
            <Text style={{ fontSize: 14, color: '#9ca3af', textAlign: 'center' }}>
              Aucune facture pour l'instant.{'\n'}Créez votre première facture ci-dessus.
            </Text>
          </View>
        ) : (
          recentInvoices.map(inv => (
            <DocumentCard
              key={inv.id}
              document={inv}
              onPress={() => router.push(`/(app)/factures/${inv.id}`)}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function MetricCard({
  label,
  value,
  icon,
  color,
  bg,
}: {
  label: string
  value: string
  icon: keyof typeof Feather.glyphMap
  color: string
  bg: string
}) {
  return (
    <View style={{
      backgroundColor: '#fff',
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: '#f0f0f0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 4,
      elevation: 1,
    }}>
      <View style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
      }}>
        <Feather name={icon} size={18} color={color} />
      </View>
      <Text style={{ fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 2 }}>{value}</Text>
      <Text style={{ fontSize: 12, color: '#6b7280' }}>{label}</Text>
    </View>
  )
}
