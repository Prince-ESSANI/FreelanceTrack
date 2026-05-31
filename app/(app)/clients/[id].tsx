import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router, Stack } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { useClients } from '../../../src/hooks/useClients'
import { useDocuments } from '../../../src/hooks/useDocuments'
import { Input } from '../../../src/components/ui/Input'
import { Button } from '../../../src/components/ui/Button'
import { DocumentCard } from '../../../src/components/document/DocumentCard'
import { Client } from '../../../src/types'
import { ClientRiskBadge } from '../../../src/components/ai/ClientRiskBadge'
import { aiAPI, RiskResult } from '../../../src/hooks/useAI'
import { getCached, setCached, AI_CACHE_TTL } from '../../../src/lib/ai-cache'

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { clients, updateClient, deleteClient } = useClients()
  const { documents: allDocs } = useDocuments()

  const client = clients.find(c => c.id === id)
  const clientDocs = allDocs.filter(d => d.client_id === id)
  const clientInvoices = clientDocs.filter(d => d.type === 'invoice')

  const [riskResult, setRiskResult] = useState<RiskResult | null>(null)
  const [riskLoading, setRiskLoading] = useState(false)

  const [name, setName] = useState('')
  const [siret, setSiret] = useState('')
  const [address, setAddress] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [city, setCity] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [contactName, setContactName] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!client || clientInvoices.length < 2) return
    const cacheKey = `risk_${id}`
    async function fetchRisk() {
      setRiskLoading(true)
      try {
        const cached = await getCached<RiskResult>(cacheKey)
        if (cached) { setRiskResult(cached); return }
        const result: RiskResult = await aiAPI.clientRisk(
          client!.name,
          clientInvoices.map(inv => ({
            number: inv.number,
            status: inv.status,
            total: (inv as any).tva_applicable ? (inv as any).total_ttc : (inv as any).total_ht,
            due_date: (inv as any).due_date,
          }))
        )
        await setCached(cacheKey, result, AI_CACHE_TTL.CLIENT_RISK)
        setRiskResult(result)
      } catch (e: any) {
        Alert.alert('Erreur IA', e?.message ?? 'Edge Function inaccessible')
      } finally { setRiskLoading(false) }
    }
    fetchRisk()
  }, [id, clientInvoices.length])

  useEffect(() => {
    if (client) {
      setName(client.name)
      setSiret(client.siret ?? '')
      setAddress(client.address ?? '')
      setPostalCode(client.postal_code ?? '')
      setCity(client.city ?? '')
      setEmail(client.email ?? '')
      setPhone(client.phone ?? '')
      setContactName(client.contact_name ?? '')
      setNotes(client.notes ?? '')
    }
  }, [client])

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Erreur', 'Le nom est obligatoire.')
      return
    }
    setSaving(true)
    try {
      await updateClient(id, {
        name: name.trim(),
        siret: siret || null,
        address: address || null,
        city: city || null,
        postal_code: postalCode || null,
        email: email || null,
        phone: phone || null,
        contact_name: contactName || null,
        notes: notes || null,
      })
      setEditing(false)
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    Alert.alert(
      'Supprimer le client',
      `Supprimer ${client?.name} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            await deleteClient(id)
            router.back()
          },
        },
      ]
    )
  }

  if (!client) {
    return (
      <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#1a2744" />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <Stack.Screen options={{
        headerShown: true,
        title: client.name,
        headerTintColor: '#1a2744',
        headerStyle: { backgroundColor: '#fff' },
        headerShadowVisible: false,
        gestureEnabled: true,
        headerBackTitle: 'Retour',
        headerRight: () => (
          <View style={{ flexDirection: 'row', gap: 8, marginRight: 4 }}>
            <TouchableOpacity onPress={() => setEditing(e => !e)} style={{ padding: 4 }}>
              <Feather name={editing ? 'x' : 'edit-2'} size={18} color="#1a2744" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDelete} style={{ padding: 4 }}>
              <Feather name="trash-2" size={18} color="#ef4444" />
            </TouchableOpacity>
          </View>
        ),
      }} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: editing ? 120 : 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {editing ? (
            <>
              <Input label="Nom / Raison sociale" value={name} onChangeText={setName} required />
              <Input label="Contact" value={contactName} onChangeText={setContactName} placeholder="Nom du contact" />
              <Input label="SIRET" value={siret} onChangeText={setSiret} keyboardType="numeric" maxLength={14} />
              <Input label="Adresse" value={address} onChangeText={setAddress} />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 0.4 }}>
                  <Input label="CP" value={postalCode} onChangeText={setPostalCode} keyboardType="numeric" maxLength={5} />
                </View>
                <View style={{ flex: 0.6 }}>
                  <Input label="Ville" value={city} onChangeText={setCity} />
                </View>
              </View>
              <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
              <Input label="Téléphone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <Input label="Notes" value={notes} onChangeText={setNotes} multiline numberOfLines={3} style={{ minHeight: 72, textAlignVertical: 'top' }} />
            </>
          ) : (
            <>
              {(riskResult || riskLoading) && (
                <View style={{ marginBottom: 16 }}>
                  {riskResult ? (
                    <ClientRiskBadge
                      score={riskResult.score}
                      label={riskResult.label}
                      explanation={riskResult.explanation}
                      color={riskResult.color}
                      size="md"
                    />
                  ) : (
                    <View style={{ backgroundColor: '#f3f4f6', borderRadius: 12, height: 80, opacity: 0.6 }} />
                  )}
                </View>
              )}
              <InfoCard client={client} />
            </>
          )}

          {clientDocs.length > 0 && (
            <>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#1a2744', marginTop: 24, marginBottom: 12 }}>
                Documents ({clientDocs.length})
              </Text>
              {clientDocs.map(doc => (
                <DocumentCard
                  key={doc.id}
                  document={doc}
                  onPress={() => router.push(`/(app)/${doc.type === 'invoice' ? 'factures' : 'devis'}/${doc.id}`)}
                />
              ))}
            </>
          )}
        </ScrollView>

        {editing && (
          <View style={{
            position: 'absolute',
            bottom: 0, left: 0, right: 0,
            backgroundColor: '#fff',
            padding: 20,
            borderTopWidth: 1,
            borderTopColor: '#f0f0f0',
          }}>
            <Button title="Enregistrer" onPress={handleSave} loading={saving} icon={<Feather name="check" size={16} color="#fff" />} />
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function InfoCard({ client }: { client: Client }) {
  return (
    <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#f0f0f0' }}>
      {[
        { label: 'Nom', value: client.name },
        { label: 'Contact', value: client.contact_name },
        { label: 'SIRET', value: client.siret },
        { label: 'Adresse', value: client.address },
        { label: 'CP / Ville', value: [client.postal_code, client.city].filter(Boolean).join(' ') || null },
        { label: 'Email', value: client.email },
        { label: 'Téléphone', value: client.phone },
        { label: 'Notes', value: client.notes },
      ]
        .filter(row => row.value)
        .map((row, i, arr) => (
          <View key={row.label} style={{
            flexDirection: 'row',
            paddingVertical: 10,
            borderBottomWidth: i < arr.length - 1 ? 1 : 0,
            borderBottomColor: '#f0f0f0',
          }}>
            <Text style={{ width: 90, fontSize: 13, color: '#9ca3af', fontWeight: '500' }}>{row.label}</Text>
            <Text style={{ flex: 1, fontSize: 13, color: '#111827' }}>{row.value}</Text>
          </View>
        ))}
    </View>
  )
}
