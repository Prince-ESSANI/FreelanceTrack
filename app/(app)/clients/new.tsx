import React, { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, Stack } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { useClients } from '../../../src/hooks/useClients'
import { Input } from '../../../src/components/ui/Input'
import { Button } from '../../../src/components/ui/Button'

export default function NewClientScreen() {
  const { createClient } = useClients()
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

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Erreur', 'Le nom du client est obligatoire.')
      return
    }
    setSaving(true)
    try {
      await createClient({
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
      router.back()
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Impossible d\'enregistrer le client.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <Stack.Screen options={{ title: 'Nouveau client', headerShown: false, gestureEnabled: true }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 20,
          paddingVertical: 16,
          backgroundColor: '#fff',
          borderBottomWidth: 1,
          borderBottomColor: '#f0f0f0',
        }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12 }}>
            <Feather name="x" size={22} color="#6b7280" />
          </TouchableOpacity>
          <Text style={{ flex: 1, fontSize: 18, fontWeight: '700', color: '#1a2744' }}>
            Nouveau client
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Input
            label="Nom / Raison sociale"
            value={name}
            onChangeText={setName}
            placeholder="Ex: ACME SAS, Jean Dupont..."
            required
            autoFocus
          />
          <Input
            label="Contact"
            value={contactName}
            onChangeText={setContactName}
            placeholder="Nom du contact"
          />
          <Input
            label="SIRET"
            value={siret}
            onChangeText={setSiret}
            placeholder="14 chiffres"
            keyboardType="numeric"
            maxLength={14}
          />

          <View style={{ height: 1, backgroundColor: '#f0f0f0', marginVertical: 8 }} />

          <Input
            label="Adresse"
            value={address}
            onChangeText={setAddress}
            placeholder="Rue, numéro..."
          />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 0.4 }}>
              <Input
                label="Code postal"
                value={postalCode}
                onChangeText={setPostalCode}
                placeholder="75001"
                keyboardType="numeric"
                maxLength={5}
              />
            </View>
            <View style={{ flex: 0.6 }}>
              <Input
                label="Ville"
                value={city}
                onChangeText={setCity}
                placeholder="Paris"
              />
            </View>
          </View>

          <View style={{ height: 1, backgroundColor: '#f0f0f0', marginVertical: 8 }} />

          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="contact@client.fr"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Input
            label="Téléphone"
            value={phone}
            onChangeText={setPhone}
            placeholder="+33 6 00 00 00 00"
            keyboardType="phone-pad"
          />
          <Input
            label="Notes"
            value={notes}
            onChangeText={setNotes}
            placeholder="Informations supplémentaires..."
            multiline
            numberOfLines={3}
            style={{ minHeight: 72, textAlignVertical: 'top' }}
          />
        </ScrollView>

        <View style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: '#fff',
          padding: 20,
          borderTopWidth: 1,
          borderTopColor: '#f0f0f0',
        }}>
          <Button
            title="Enregistrer le client"
            onPress={handleSave}
            loading={saving}
            icon={<Feather name="check" size={16} color="#fff" />}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
