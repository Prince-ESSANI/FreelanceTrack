import React, { useState } from 'react'
import {
  View,
  Text,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native'
import { router } from 'expo-router'
import { supabase } from '../../src/lib/supabase'
import { Input } from '../../src/components/ui/Input'
import { Button } from '../../src/components/ui/Button'

export default function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs.')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) {
      Alert.alert('Erreur de connexion', error.message)
    } else {
      router.replace('/(app)')
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#f8fafc' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ marginBottom: 40, alignItems: 'center' }}>
          <View style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            backgroundColor: '#1a2744',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 20,
          }}>
            <Text style={{ fontSize: 28, color: '#fff' }}>F</Text>
          </View>
          <Text style={{ fontSize: 28, fontWeight: '800', color: '#1a2744', marginBottom: 8 }}>
            FreelanceTrack
          </Text>
          <Text style={{ fontSize: 15, color: '#6b7280', textAlign: 'center' }}>
            Gérez vos factures et devis simplement
          </Text>
        </View>

        <View style={{
          backgroundColor: '#fff',
          borderRadius: 20,
          padding: 24,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
          elevation: 3,
        }}>
          <Text style={{ fontSize: 20, fontWeight: '700', color: '#1a2744', marginBottom: 20 }}>
            Connexion
          </Text>

          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="vous@exemple.fr"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            required
          />

          <Input
            label="Mot de passe"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
            autoComplete="password"
            required
          />

          <Button
            title="Se connecter"
            onPress={handleLogin}
            loading={loading}
            style={{ marginTop: 8 }}
          />

          <TouchableOpacity
            onPress={() => router.push('/(auth)/register')}
            style={{ marginTop: 16, alignItems: 'center' }}
          >
            <Text style={{ fontSize: 14, color: '#6b7280' }}>
              Pas encore de compte ?{' '}
              <Text style={{ color: '#1a2744', fontWeight: '600' }}>Créer un compte</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
