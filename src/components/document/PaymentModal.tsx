import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native'
import { Feather } from '@expo/vector-icons'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { formatCurrency } from '../../lib/document-utils'

const PAYMENT_METHODS = ['Virement', 'Chèque', 'Stripe', 'PayPal', 'Espèces', 'Autre'] as const
type PaymentMethod = typeof PAYMENT_METHODS[number]

interface PaymentModalProps {
  visible: boolean
  totalAmount: number
  onClose: () => void
  onConfirm: (amount: number, date: string, method: string) => Promise<void>
}

export function PaymentModal({ visible, totalAmount, onClose, onConfirm }: PaymentModalProps) {
  const today = new Date().toISOString().split('T')[0]
  const [amount, setAmount] = useState(String(totalAmount))
  const [date, setDate] = useState(today)
  const [method, setMethod] = useState<PaymentMethod>('Virement')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (visible) {
      setAmount(String(Math.round(totalAmount * 100) / 100))
      setDate(new Date().toISOString().split('T')[0])
      setMethod('Virement')
    }
  }, [visible, totalAmount])

  async function handleConfirm() {
    const amountNum = parseFloat(amount.replace(',', '.'))
    if (isNaN(amountNum) || amountNum <= 0) {
      Alert.alert('Erreur', 'Montant invalide.')
      return
    }
    if (!date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Erreur', 'Date invalide (format : AAAA-MM-JJ).')
      return
    }
    setSaving(true)
    try {
      await onConfirm(amountNum, date, method)
      onClose()
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Erreur lors de l\'enregistrement.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 20,
          paddingVertical: 16,
          borderBottomWidth: 1,
          borderBottomColor: '#f0f0f0',
        }}>
          <View style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: '#d1fae5',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 10,
          }}>
            <Feather name="check-circle" size={18} color="#0F6E56" />
          </View>
          <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: '#1a2744' }}>
            Enregistrer un paiement
          </Text>
          <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
            <Feather name="x" size={20} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          <Input
            label="Montant reçu (€)"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            hint={`Total de la facture : ${formatCurrency(totalAmount)}`}
          />
          <Input
            label="Date du paiement"
            value={date}
            onChangeText={setDate}
            placeholder="yyyy-mm-dd"
          />

          <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 10, marginTop: 4 }}>
            Moyen de paiement
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
            {PAYMENT_METHODS.map(m => (
              <TouchableOpacity
                key={m}
                onPress={() => setMethod(m)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 20,
                  borderWidth: 1.5,
                  borderColor: method === m ? '#1a2744' : '#e5e7eb',
                  backgroundColor: method === m ? '#1a2744' : '#fff',
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: method === m ? '#fff' : '#6b7280' }}>
                  {m}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button
            title="Confirmer le paiement"
            onPress={handleConfirm}
            loading={saving}
            icon={<Feather name="check" size={16} color="#fff" />}
          />
        </ScrollView>
      </View>
    </Modal>
  )
}
