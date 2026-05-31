import React, { useState, useEffect, useRef } from 'react'
import { View, Text, TouchableOpacity, ActivityIndicator, Animated, Alert } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { DigestResult, aiAPI } from '../../hooks/useAI'
import { MonthlyDigestModal } from './MonthlyDigestModal'
import { getCached, setCached, AI_CACHE_TTL } from '../../lib/ai-cache'
import { format, subMonths } from 'date-fns'
import { fr } from 'date-fns/locale'

interface MonthlyDigestCardProps {
  invoices: any[]
  quotes: any[]
}

function ShimmerIcon() {
  const anim = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 1000, useNativeDriver: true }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [])
  const color = anim.interpolate({ inputRange: [0, 1], outputRange: ['#c4b5fd', '#7c3aed'] })

  return (
    <Animated.Text style={{ fontSize: 20, color }}>✨</Animated.Text>
  )
}

export function MonthlyDigestCard({ invoices, quotes }: MonthlyDigestCardProps) {
  const [modalVisible, setModalVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [digest, setDigest] = useState<DigestResult | null>(null)

  const prevMonth = subMonths(new Date(), 1)
  const monthKey = format(prevMonth, 'yyyy-MM')
  const monthLabel = format(prevMonth, 'MMMM yyyy', { locale: fr })
  const cacheKey = `digest_${monthKey}`

  useEffect(() => {
    getCached<DigestResult>(cacheKey).then(cached => {
      if (cached) setDigest(cached)
    })
  }, [])

  async function buildAndFetch() {
    if (loading) return

    // Check cache first
    const cached = await getCached<DigestResult>(cacheKey)
    if (cached) {
      setDigest(cached)
      setModalVisible(true)
      return
    }

    setLoading(true)
    try {
      const prevMonthStr = monthKey
      const prevPrevMonthStr = format(subMonths(new Date(), 2), 'yyyy-MM')

      const prevMonthInvoices = invoices.filter(inv => inv.issue_date?.startsWith(prevMonthStr))
      const prevPrevMonthInvoices = invoices.filter(inv => inv.issue_date?.startsWith(prevPrevMonthStr))

      const revCollected = prevMonthInvoices
        .filter(i => i.status === 'paid')
        .reduce((s: number, i: any) => s + (i.tva_applicable ? i.total_ttc : i.total_ht), 0)

      const revPending = prevMonthInvoices
        .filter(i => ['sent', 'overdue'].includes(i.status))
        .reduce((s: number, i: any) => s + (i.tva_applicable ? i.total_ttc : i.total_ht), 0)

      const prevRevCollected = prevPrevMonthInvoices
        .filter(i => i.status === 'paid')
        .reduce((s: number, i: any) => s + (i.tva_applicable ? i.total_ttc : i.total_ht), 0)

      const overdueCount = prevMonthInvoices.filter(i => i.status === 'overdue').length
      const prevMonthQuotes = quotes.filter(q => q.issue_date?.startsWith(prevMonthStr))
      const acceptedQuotes = prevMonthQuotes.filter(q => q.status === 'accepted').length
      const totalQuotes = prevMonthQuotes.filter(q => q.status !== 'draft').length
      const conversionRate = totalQuotes > 0 ? Math.round((acceptedQuotes / totalQuotes) * 100) : 0

      // Top 3 clients by revenue
      const clientTotals: Record<string, { name: string; total: number }> = {}
      prevMonthInvoices.filter(i => i.status === 'paid' && i.client).forEach((inv: any) => {
        const id = inv.client_id
        if (!clientTotals[id]) clientTotals[id] = { name: inv.client?.name ?? 'Client', total: 0 }
        clientTotals[id].total += inv.tva_applicable ? inv.total_ttc : inv.total_ht
      })
      const topClients = Object.values(clientTotals)
        .sort((a, b) => b.total - a.total)
        .slice(0, 3)

      const result = await aiAPI.monthlyDigest({
        month_label: monthLabel,
        revenue_collected: Math.round(revCollected),
        revenue_pending: Math.round(revPending),
        invoice_count: prevMonthInvoices.length,
        quote_count: prevMonthQuotes.length,
        conversion_rate: conversionRate,
        top_clients: topClients.length > 0 ? topClients : [{ name: 'Aucun client', total: 0 }],
        overdue_count: overdueCount,
        prev_month_revenue: Math.round(prevRevCollected),
      })

      await setCached(cacheKey, result, AI_CACHE_TTL.MONTHLY_DIGEST)
      setDigest(result)
      setModalVisible(true)
    } catch (e: any) {
      Alert.alert('Erreur IA', e?.message ?? 'Edge Function inaccessible')
      setDigest({
        title: 'Analyse mensuelle (simulation)',
        performance: 'Les données de performance sont en cours de traitement.',
        attention: 'Vérifiez les factures impayées de la période.',
        conseil: 'Continuez à documenter vos prestations régulièrement.',
        score: 6,
        score_label: 'Bon',
      })
    } finally {
      setLoading(false)
    }
  }

  const SCORE_COLORS: Record<string, string> = {
    'Excellent': '#059669',
    'Bon':       '#2563eb',
    'Moyen':     '#d97706',
    'Difficile': '#dc2626',
  }

  return (
    <>
      <TouchableOpacity
        onPress={buildAndFetch}
        activeOpacity={0.75}
        style={{
          backgroundColor: '#fff',
          borderRadius: 16,
          padding: 16,
          marginBottom: 20,
          borderWidth: 1,
          borderColor: '#ede9fe',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <View style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          backgroundColor: '#ede9fe',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {loading ? (
            <ActivityIndicator size="small" color="#7c3aed" />
          ) : (
            <ShimmerIcon />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#1a2744' }}>
            Votre bilan {monthLabel}
          </Text>
          {digest ? (
            <Text style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }} numberOfLines={1}>
              {digest.title}
            </Text>
          ) : (
            <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
              Analyse IA de votre activité
            </Text>
          )}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {digest && (
            <View style={{
              backgroundColor: '#ede9fe',
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 8,
            }}>
              <Text style={{
                fontSize: 12,
                fontWeight: '800',
                color: SCORE_COLORS[digest.score_label] ?? '#7c3aed',
              }}>
                {digest.score}/10
              </Text>
            </View>
          )}
          <Feather name="chevron-right" size={18} color="#c4b5fd" />
        </View>
      </TouchableOpacity>

      {digest && (
        <MonthlyDigestModal
          visible={modalVisible}
          result={digest}
          monthLabel={monthLabel}
          onClose={() => setModalVisible(false)}
        />
      )}
    </>
  )
}
