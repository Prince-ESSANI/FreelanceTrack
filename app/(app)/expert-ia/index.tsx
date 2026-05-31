import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, Stack } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { supabase } from '../../../src/lib/supabase'
import { useProfile } from '../../../src/hooks/useProfile'

const STORAGE_KEY = 'expert_ia_history'
const BASE = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '') + '/functions/v1'

const WELCOME = {
  role: 'assistant' as const,
  content: "Bonjour ! Je suis ExpertIA, votre expert-comptable virtuel.\n\nJe peux vous aider sur : TVA, cotisations URSSAF, déclarations, facturation, obligations légales... Posez-moi vos questions !",
}

const SUGGESTIONS = [
  'Seuils TVA 2025',
  'Cotisations URSSAF',
  'Mentions facture obligatoires',
  'Déclaration CA mensuelle',
  'ACRE première année',
]

interface Message { role: 'user' | 'assistant'; content: string }

export default function ExpertIAScreen() {
  const { profile } = useProfile()
  const [messages, setMessages] = useState<Message[]>([WELCOME])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [dots, setDots] = useState('.')
  const scrollRef = useRef<ScrollView>(null)

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(v => {
      if (v) {
        try {
          const saved: Message[] = JSON.parse(v)
          if (saved.length > 0) setMessages(saved)
        } catch { /* ignore */ }
      }
    })
  }, [])

  useEffect(() => {
    if (!loading) return
    const id = setInterval(() => setDots(d => d.length >= 3 ? '.' : d + '.'), 500)
    return () => clearInterval(id)
  }, [loading])

  function saveHistory(msgs: Message[]) {
    const last100 = msgs.slice(-100)
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(last100))
  }

  async function send(text: string) {
    const trimmed = text.trim()
    if (!trimmed || loading) return
    setInput('')

    const userMsg: Message = { role: 'user', content: trimmed }
    const updated = [...messages, userMsg]
    setMessages(updated)
    setLoading(true)

    try {
      const { data } = await supabase.auth.getSession()
      const token = data?.session?.access_token
      const res = await fetch(`${BASE}/ai-expert-comptable`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages: updated.map(m => ({ role: m.role, content: m.content })),
          user_context: {
            siret: profile?.siret,
            tva_applicable: profile?.tva_applicable,
          },
        }),
      })
      const data2 = await res.json()
      if (!res.ok) throw new Error(data2.error ?? `Erreur ${res.status}`)
      const reply: Message = { role: 'assistant', content: data2.reply }
      const final = [...updated, reply]
      setMessages(final)
      saveHistory(final)
    } catch (e: any) {
      Alert.alert('Erreur', e.message ?? 'Impossible de contacter ExpertIA.')
      setMessages(updated)
    } finally {
      setLoading(false)
    }
  }

  function clearHistory() {
    Alert.alert('Nouvelle conversation', 'Effacer l\'historique ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Effacer', style: 'destructive', onPress: () => {
          setMessages([WELCOME])
          AsyncStorage.removeItem(STORAGE_KEY)
        },
      },
    ])
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: true }} />
      {/* Header */}
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingVertical: 12,
        backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
      }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 10 }}>
          <Feather name="arrow-left" size={22} color="#1a2744" />
        </TouchableOpacity>
        <View style={{
          width: 36, height: 36, borderRadius: 10,
          backgroundColor: '#7c3aed', alignItems: 'center', justifyContent: 'center', marginRight: 10,
        }}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff' }}>EA</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1a2744' }}>ExpertIA 💼</Text>
            <View style={{ backgroundColor: '#7c3aed', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6 }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: '#fff' }}>PRO</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#0F6E56' }} />
            <Text style={{ fontSize: 11, color: '#6b7280' }}>En ligne 24/7</Text>
          </View>
        </View>
        <TouchableOpacity onPress={clearHistory} style={{ padding: 6 }}>
          <Feather name="rotate-ccw" size={18} color="#9ca3af" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((msg, i) => (
            <View key={i} style={{
              flexDirection: 'row',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              marginBottom: 12,
              alignItems: 'flex-end',
              gap: 8,
            }}>
              {msg.role === 'assistant' && (
                <View style={{
                  width: 28, height: 28, borderRadius: 8,
                  backgroundColor: '#7c3aed', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#fff' }}>EA</Text>
                </View>
              )}
              <View style={{
                maxWidth: '78%',
                backgroundColor: msg.role === 'user' ? '#1a2744' : '#f3f4f6',
                borderRadius: 16,
                borderBottomRightRadius: msg.role === 'user' ? 4 : 16,
                borderBottomLeftRadius: msg.role === 'assistant' ? 4 : 16,
                padding: 12,
              }}>
                <Text style={{ fontSize: 14, color: msg.role === 'user' ? '#fff' : '#111827', lineHeight: 20 }}>
                  {msg.content}
                </Text>
              </View>
            </View>
          ))}
          {loading && (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 12 }}>
              <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#7c3aed', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#fff' }}>EA</Text>
              </View>
              <View style={{ backgroundColor: '#f3f4f6', borderRadius: 16, borderBottomLeftRadius: 4, padding: 12 }}>
                <Text style={{ fontSize: 16, color: '#9ca3af' }}>ExpertIA écrit{dots}</Text>
              </View>
            </View>
          )}

          {/* Quick suggestions (only when 1 message) */}
          {messages.length === 1 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              {SUGGESTIONS.map(s => (
                <TouchableOpacity key={s} onPress={() => send(s)}
                  style={{ backgroundColor: '#ede9fe', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 }}>
                  <Text style={{ fontSize: 13, color: '#7c3aed', fontWeight: '600' }}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Input */}
        <View style={{
          flexDirection: 'row', alignItems: 'flex-end', gap: 10,
          padding: 12, backgroundColor: '#fff',
          borderTopWidth: 1, borderTopColor: '#f0f0f0',
        }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Posez votre question..."
            placeholderTextColor="#9ca3af"
            multiline
            style={{
              flex: 1, fontSize: 15, color: '#111827',
              backgroundColor: '#f3f4f6', borderRadius: 12,
              paddingHorizontal: 14, paddingVertical: 10,
              maxHeight: 120,
            }}
            onSubmitEditing={() => send(input)}
            blurOnSubmit={false}
          />
          <TouchableOpacity
            onPress={() => send(input)}
            disabled={!input.trim() || loading}
            style={{
              width: 42, height: 42, borderRadius: 12,
              backgroundColor: input.trim() && !loading ? '#1a2744' : '#e5e7eb',
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Feather name="send" size={18} color={input.trim() && !loading ? '#fff' : '#9ca3af'} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
