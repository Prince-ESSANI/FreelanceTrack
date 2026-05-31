import React, { useState, useMemo, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useFocusEffect } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { useDocuments } from '../../../src/hooks/useDocuments'
import { DocumentCard } from '../../../src/components/document/DocumentCard'
import { EmptyState } from '../../../src/components/ui/EmptyState'
import { Document } from '../../../src/types'

const FILTERS = [
  { key: 'all', label: 'Tous' },
  { key: 'draft', label: 'Brouillon' },
  { key: 'sent', label: 'Envoyé' },
  { key: 'paid', label: 'Payé' },
  { key: 'overdue', label: 'En retard' },
]

export default function FacturesListScreen() {
  const { documents, loading, deleteDocument, refetch } = useDocuments('invoice')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [refreshing, setRefreshing] = useState(false)

  useFocusEffect(useCallback(() => { refetch() }, []))

  const filtered = useMemo(() => {
    return documents.filter(doc => {
      const matchesFilter = filter === 'all' || doc.status === filter
      const q = search.toLowerCase().trim()
      const matchesSearch = !q || (
        doc.number.toLowerCase().includes(q) ||
        (doc.client?.name ?? '').toLowerCase().includes(q) ||
        (doc.subject ?? '').toLowerCase().includes(q) ||
        String(doc.total_ttc).includes(q)
      )
      return matchesFilter && matchesSearch
    })
  }, [documents, search, filter])

  async function handleDelete(doc: Document) {
    Alert.alert(
      'Supprimer la facture',
      `Supprimer la facture ${doc.number} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDocument(doc.id)
            } catch (e: any) {
              Alert.alert('Erreur', e.message)
            }
          },
        },
      ]
    )
  }

  async function onRefresh() {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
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
        <Text style={{ flex: 1, fontSize: 22, fontWeight: '800', color: '#1a2744' }}>Factures</Text>
        <TouchableOpacity
          onPress={() => router.push('/(app)/factures/new')}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: '#1a2744',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#fff',
          borderRadius: 12,
          paddingHorizontal: 12,
          borderWidth: 1,
          borderColor: '#e5e7eb',
          marginBottom: 12,
        }}>
          <Feather name="search" size={16} color="#9ca3af" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Rechercher une facture..."
            placeholderTextColor="#9ca3af"
            style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 14, color: '#111827' }}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Feather name="x" size={16} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {FILTERS.map(f => (
              <TouchableOpacity
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 20,
                  backgroundColor: filter === f.key ? '#1a2744' : '#fff',
                  borderWidth: 1,
                  borderColor: filter === f.key ? '#1a2744' : '#e5e7eb',
                }}
              >
                <Text style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: filter === f.key ? '#fff' : '#6b7280',
                }}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#1a2744" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={{ position: 'relative' }}>
              <DocumentCard
                document={item}
                onPress={() => router.push(`/(app)/factures/${item.id}`)}
              />
              <TouchableOpacity
                onPress={() => handleDelete(item)}
                style={{
                  position: 'absolute',
                  right: 4,
                  top: 4,
                  padding: 6,
                }}
              >
                <Feather name="trash-2" size={14} color="#d1d5db" />
              </TouchableOpacity>
            </View>
          )}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <EmptyState
              icon="file-text"
              title={search.trim() ? `Aucun résultat pour "${search.trim()}"` : 'Aucune facture'}
              description={search.trim() ? 'Essayez un autre terme de recherche.' : 'Créez votre première facture en appuyant sur le bouton +'}
              action={!search.trim() ? { label: 'Nouvelle facture', onPress: () => router.push('/(app)/factures/new') } : undefined}
            />
          }
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        onPress={() => router.push('/(app)/factures/new')}
        style={{
          position: 'absolute',
          bottom: 24,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: '#1a2744',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 8,
          elevation: 6,
        }}
      >
        <Feather name="plus" size={26} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  )
}
