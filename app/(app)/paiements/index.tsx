import React, { useMemo, useCallback } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useFocusEffect, Stack } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import * as Clipboard from 'expo-clipboard'
import { useProfile } from '../../../src/hooks/useProfile'
import { useDocuments } from '../../../src/hooks/useDocuments'
import { formatCurrency } from '../../../src/lib/document-utils'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

const METHOD_COLORS: Record<string, { bg: string; text: string }> = {
  Stripe:    { bg: '#ede9fe', text: '#7c3aed' },
  PayPal:    { bg: '#dbeafe', text: '#1d4ed8' },
  Virement:  { bg: '#d1fae5', text: '#0F6E56' },
  Chèque:    { bg: '#fef3c7', text: '#d97706' },
  Espèces:   { bg: '#f0fdf4', text: '#16a34a' },
}

function methodStyle(method?: string | null) {
  return METHOD_COLORS[method ?? ''] ?? { bg: '#f3f4f6', text: '#6b7280' }
}

function formatDate(d: string | null | undefined) {
  if (!d) return '—'
  try { return format(new Date(d), 'd MMM yyyy', { locale: fr }) } catch { return d }
}

export default function PaiementsScreen() {
  const { profile } = useProfile()
  const { documents, refetch } = useDocuments('invoice')

  useFocusEffect(useCallback(() => { refetch() }, []))

  const history = useMemo(() =>
    documents
      .filter(d => d.status === 'paid' || (d.paid_amount && d.paid_amount > 0))
      .sort((a, b) => (b.paid_at ?? '').localeCompare(a.paid_at ?? '')),
    [documents]
  )

  const toCollect = useMemo(() =>
    documents.filter(d => d.status === 'sent' || d.status === 'overdue'),
    [documents]
  )

  const totalToCollect = useMemo(() =>
    toCollect.reduce((sum, d) => sum + (d.tva_applicable ? d.total_ttc : d.total_ht), 0),
    [toCollect]
  )

  async function copyLink(link: string, label: string) {
    await Clipboard.setStringAsync(link)
    Alert.alert('Copié', `${label} copié dans le presse-papier.`)
  }

  const canGoBack = router.canGoBack()

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: true }} />
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 20, paddingVertical: 16,
        backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
      }}>
        {canGoBack && (
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12 }}>
            <Feather name="arrow-left" size={22} color="#1a2744" />
          </TouchableOpacity>
        )}
        <Text style={{ flex: 1, fontSize: 22, fontWeight: '800', color: '#1a2744' }}>Paiements</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>

        {/* Liens de paiement */}
        <Text style={{ fontSize: 13, fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>
          Mes liens de paiement
        </Text>
        <View style={{ backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#f0f0f0', marginBottom: 20, overflow: 'hidden' }}>
          {/* Stripe */}
          <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: '#ede9fe', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
              <Feather name="credit-card" size={18} color="#7c3aed" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#111827' }}>Stripe</Text>
              <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }} numberOfLines={1}>
                {profile?.stripe_payment_link ?? 'Non configuré'}
              </Text>
            </View>
            {profile?.stripe_payment_link ? (
              <TouchableOpacity onPress={() => copyLink(profile.stripe_payment_link!, 'Lien Stripe')}
                style={{ padding: 8, backgroundColor: '#ede9fe', borderRadius: 8 }}>
                <Feather name="copy" size={16} color="#7c3aed" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => router.push('/(app)/parametres')}
                style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#f3f4f6', borderRadius: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#6b7280' }}>Configurer</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* PayPal */}
          <View style={{ padding: 16, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: '#dbeafe', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
              <Feather name="link" size={18} color="#1d4ed8" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#111827' }}>PayPal</Text>
              <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }} numberOfLines={1}>
                {profile?.paypal_me_link ?? 'Non configuré'}
              </Text>
            </View>
            {profile?.paypal_me_link ? (
              <TouchableOpacity onPress={() => copyLink(profile.paypal_me_link!, 'Lien PayPal')}
                style={{ padding: 8, backgroundColor: '#dbeafe', borderRadius: 8 }}>
                <Feather name="copy" size={16} color="#1d4ed8" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => router.push('/(app)/parametres')}
                style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#f3f4f6', borderRadius: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#6b7280' }}>Configurer</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* À encaisser */}
        <Text style={{ fontSize: 13, fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>
          À encaisser
        </Text>
        {toCollect.length > 0 && (
          <View style={{ backgroundColor: '#1a2744', borderRadius: 14, padding: 16, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.7)' }}>Total à encaisser</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff' }}>{formatCurrency(totalToCollect)}</Text>
          </View>
        )}
        {toCollect.length === 0 ? (
          <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 20, borderWidth: 1, borderColor: '#f0f0f0', alignItems: 'center', marginBottom: 20 }}>
            <Feather name="check-circle" size={24} color="#0F6E56" />
            <Text style={{ fontSize: 14, color: '#6b7280', marginTop: 8 }}>Aucune facture en attente</Text>
          </View>
        ) : (
          <View style={{ marginBottom: 20 }}>
            {toCollect.map(doc => (
              <View key={doc.id} style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: doc.status === 'overdue' ? '#fecaca' : '#f0f0f0' }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#111827' }}>{doc.number}</Text>
                    <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{doc.client?.name ?? '—'}</Text>
                    {doc.status === 'overdue' && (
                      <Text style={{ fontSize: 11, color: '#ef4444', fontWeight: '600', marginTop: 4 }}>En retard</Text>
                    )}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#1a2744' }}>
                      {formatCurrency(doc.tva_applicable ? doc.total_ttc : doc.total_ht)}
                    </Text>
                    {doc.due_date && (
                      <Text style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>Éch. {formatDate(doc.due_date)}</Text>
                    )}
                  </View>
                </View>
                {doc.status === 'overdue' && (
                  <TouchableOpacity
                    onPress={() => router.push(`/(app)/factures/${doc.id}`)}
                    style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: '#fee2e2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}>
                    <Feather name="mail" size={14} color="#ef4444" />
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#ef4444' }}>Relancer</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Historique */}
        <Text style={{ fontSize: 13, fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>
          Historique des paiements
        </Text>
        {history.length === 0 ? (
          <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 20, borderWidth: 1, borderColor: '#f0f0f0', alignItems: 'center' }}>
            <Text style={{ fontSize: 14, color: '#6b7280' }}>Aucun paiement enregistré</Text>
          </View>
        ) : (
          history.map(doc => {
            const ms = methodStyle(doc.payment_method)
            return (
              <TouchableOpacity
                key={doc.id}
                onPress={() => router.push(`/(app)/factures/${doc.id}`)}
                style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: '#f0f0f0', flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#111827' }}>{doc.number}</Text>
                  <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{doc.client?.name ?? '—'} · {formatDate(doc.paid_at)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F6E56' }}>
                    {formatCurrency(doc.paid_amount ?? doc.total_ttc)}
                  </Text>
                  {doc.payment_method && (
                    <View style={{ backgroundColor: ms.bg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: ms.text }}>{doc.payment_method}</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            )
          })
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
