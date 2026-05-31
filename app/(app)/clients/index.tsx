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
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useFocusEffect } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { useClients } from '../../../src/hooks/useClients'
import { EmptyState } from '../../../src/components/ui/EmptyState'
import { Client } from '../../../src/types'

const AVATAR_COLORS = ['#1a2744', '#0F6E56', '#185FA5', '#993C1D', '#7c3aed', '#d97706']

function getAvatarColor(name: string): string {
  const idx = name.charCodeAt(0) % AVATAR_COLORS.length
  return AVATAR_COLORS[idx]
}

export default function ClientsListScreen() {
  const { clients, loading, deleteClient, refetch } = useClients()
  const [search, setSearch] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  useFocusEffect(
    useCallback(() => {
      refetch()
    }, [])
  )

  const filtered = useMemo(() => {
    if (!search) return clients
    const q = search.toLowerCase()
    return clients.filter(c =>
      c.name.toLowerCase().includes(q) ||
      (c.email ?? '').toLowerCase().includes(q) ||
      (c.city ?? '').toLowerCase().includes(q) ||
      (c.phone ?? '').toLowerCase().includes(q)
    )
  }, [clients, search])

  async function handleDelete(client: Client) {
    Alert.alert(
      'Supprimer le client',
      `Supprimer ${client.name} ? Les factures et devis associés resteront.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try { await deleteClient(client.id) }
            catch (e: any) { Alert.alert('Erreur', e.message) }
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
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
      }}>
        <Text style={{ flex: 1, fontSize: 22, fontWeight: '800', color: '#1a2744' }}>Clients</Text>
        <TouchableOpacity
          onPress={() => router.push('/(app)/clients/new')}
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
            placeholder="Rechercher un client..."
            placeholderTextColor="#9ca3af"
            style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 14, color: '#111827' }}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Feather name="x" size={16} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>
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
            <TouchableOpacity
              onPress={() => router.push(`/(app)/clients/${item.id}`)}
              activeOpacity={0.75}
              style={{
                backgroundColor: '#fff',
                borderRadius: 14,
                padding: 14,
                marginBottom: 8,
                flexDirection: 'row',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#f0f0f0',
                gap: 12,
              }}
            >
              <View style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: getAvatarColor(item.name),
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#fff' }}>
                  {item.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: '#111827' }}>{item.name}</Text>
                {item.email && <Text style={{ fontSize: 13, color: '#9ca3af', marginTop: 2 }}>{item.email}</Text>}
                {item.city && <Text style={{ fontSize: 12, color: '#9ca3af' }}>{item.city}</Text>}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <TouchableOpacity onPress={() => handleDelete(item)} style={{ padding: 6 }}>
                  <Feather name="trash-2" size={16} color="#d1d5db" />
                </TouchableOpacity>
                <Feather name="chevron-right" size={18} color="#d1d5db" />
              </View>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <EmptyState
              icon="users"
              title="Aucun client"
              description="Ajoutez votre premier client pour commencer à créer des documents."
              action={{ label: 'Nouveau client', onPress: () => router.push('/(app)/clients/new') }}
            />
          }
        />
      )}

      <TouchableOpacity
        onPress={() => router.push('/(app)/clients/new')}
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
