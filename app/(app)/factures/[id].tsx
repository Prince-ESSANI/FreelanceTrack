import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router, Stack } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import * as Clipboard from 'expo-clipboard'
import { useDocuments } from '../../../src/hooks/useDocuments'
import { useProfile } from '../../../src/hooks/useProfile'
import { Document } from '../../../src/types'
import { StatusBadge } from '../../../src/components/ui/Badge'
import { Button } from '../../../src/components/ui/Button'
import { formatCurrency } from '../../../src/lib/document-utils'
import { exportDocumentPDF, exportFacturXML, printDocument } from '../../../src/lib/pdf'
import { format, differenceInDays } from 'date-fns'
import { fr } from 'date-fns/locale'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { AIReminderModal } from '../../../src/components/ai/AIReminderModal'
import { PaymentModal } from '../../../src/components/document/PaymentModal'
import { aiAPI, ReminderResult } from '../../../src/hooks/useAI'

export default function FactureDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { getDocument, updateDocumentStatus, convertQuoteToInvoice, deleteDocument, duplicateDocument, recordPayment } = useDocuments()
  const { profile } = useProfile()
  const [doc, setDoc] = useState<Document | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [paymentModalVisible, setPaymentModalVisible] = useState(false)
  const [reminderModalVisible, setReminderModalVisible] = useState(false)
  const [reminderLoading, setReminderLoading] = useState(false)
  const [reminderResult, setReminderResult] = useState<ReminderResult | null>(null)
  const [reminderError, setReminderError] = useState<string | null>(null)
  const [reminderCount, setReminderCount] = useState(0)

  useEffect(() => {
    fetchDoc()
    AsyncStorage.getItem(`reminder_count_${id}`).then(v => {
      if (v) setReminderCount(parseInt(v, 10))
    })
  }, [id])

  async function fetchDoc() {
    try {
      const data = await getDocument(id)
      setDoc(data)
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleStatusChange(status: string, label: string) {
    Alert.alert(`Marquer comme "${label}"`, 'Confirmer le changement de statut ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Confirmer',
        onPress: async () => {
          setActionLoading(status)
          try {
            await updateDocumentStatus(id, status)
            setDoc(prev => prev ? { ...prev, status: status as any } : null)
          } catch (e: any) {
            Alert.alert('Erreur', e.message)
          } finally {
            setActionLoading(null)
          }
        },
      },
    ])
  }

  async function handleExportPDF() {
    if (!doc || !profile) return
    setActionLoading('pdf')
    try {
      await exportDocumentPDF(doc, profile)
      if (doc.type === 'invoice') {
        Alert.alert(
          'Factur-X',
          'Voulez-vous aussi exporter le fichier XML Factur-X pour votre comptabilité ?',
          [
            { text: 'Non', style: 'cancel' },
            {
              text: 'Exporter XML',
              onPress: async () => {
                try { await exportFacturXML(doc!, profile!) }
                catch (e: any) { Alert.alert('Erreur XML', e?.message ?? 'Impossible d\'exporter le XML.') }
              },
            },
          ]
        )
      }
    } catch (e: any) {
      Alert.alert('Erreur PDF', e?.message ?? 'Impossible de générer le PDF.')
    } finally {
      setActionLoading(null)
    }
  }

  async function handlePrint() {
    if (!doc || !profile) return
    setActionLoading('print')
    try { await printDocument(doc, profile) }
    catch (e: any) { Alert.alert('Erreur', e.message) }
    finally { setActionLoading(null) }
  }

  async function handleRelance() {
    if (!doc?.client?.email) {
      Alert.alert('Email manquant', 'Ce client n\'a pas d\'email renseigné.')
      return
    }
    const subject = encodeURIComponent(`Relance facture ${doc.number}`)
    const body = encodeURIComponent(`Bonjour,\n\nJe me permets de vous relancer concernant la facture ${doc.number} d'un montant de ${formatCurrency(doc.tva_applicable ? doc.total_ttc : doc.total_ht)} restant à régler.\n\nCordialement`)
    await Linking.openURL(`mailto:${doc.client.email}?subject=${subject}&body=${body}`)
  }

  async function handleDelete() {
    Alert.alert('Supprimer', `Supprimer définitivement le document ${doc?.number} ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: async () => { await deleteDocument(id); router.back() },
      },
    ])
  }

  async function handleDuplicate() {
    if (!profile || !doc) return
    setActionLoading('duplicate')
    try {
      const newDoc = await duplicateDocument(id, profile)
      router.replace(`/(app)/factures/${newDoc.id}`)
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      setActionLoading(null)
    }
  }

  async function handlePaymentConfirm(amount: number, date: string, method: string) {
    if (!doc) return
    const total = doc.tva_applicable ? doc.total_ttc : doc.total_ht
    const newStatus = amount >= total ? 'paid' : 'sent'
    await recordPayment(id, amount, date, method, newStatus)
    setDoc(prev => prev ? { ...prev, paid_amount: amount, paid_at: date, payment_method: method, status: newStatus as any } : null)
  }

  async function handleCopyStripeLink() {
    if (!profile?.stripe_payment_link) return
    await Clipboard.setStringAsync(profile.stripe_payment_link)
    Alert.alert('Copié', 'Lien Stripe copié dans le presse-papier.')
  }

  async function handleCopyPaypalLink() {
    if (!profile?.paypal_me_link) return
    await Clipboard.setStringAsync(profile.paypal_me_link)
    Alert.alert('Copié', 'Lien PayPal copié dans le presse-papier.')
  }

  async function handleConvertToInvoice() {
    if (!profile || !doc) return
    Alert.alert('Convertir en facture', 'Ce devis sera marqué comme accepté et une facture brouillon sera créée.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Convertir',
        onPress: async () => {
          setActionLoading('convert')
          try {
            const invoice = await convertQuoteToInvoice(id, profile)
            router.replace(`/(app)/factures/${invoice.id}`)
          } catch (e: any) {
            Alert.alert('Erreur', e.message)
          } finally {
            setActionLoading(null)
          }
        },
      },
    ])
  }

  async function handleAIReminder() {
    if (!doc || !profile) return
    setReminderLoading(true)
    setReminderError(null)
    setReminderResult(null)
    setReminderModalVisible(true)
    try {
      const daysLateLocal = doc.due_date
        ? Math.max(0, differenceInDays(new Date(), new Date(doc.due_date))) : 0
      const result: ReminderResult = await aiAPI.generateReminder({
        invoice_number: doc.number,
        amount_ttc: doc.tva_applicable ? doc.total_ttc : doc.total_ht,
        client_name: doc.client?.name ?? 'Client',
        due_date: doc.due_date ?? '',
        days_late: daysLateLocal,
        freelance_name: profile.full_name ?? '',
        reminder_count: reminderCount,
      })
      setReminderResult(result)
      const newCount = reminderCount + 1
      setReminderCount(newCount)
      await AsyncStorage.setItem(`reminder_count_${id}`, String(newCount))
    } catch (e: any) {
      const daysLateLocal = doc.due_date
        ? Math.max(0, differenceInDays(new Date(), new Date(doc.due_date))) : 0
      setReminderResult({
        subject: `Relance - Facture ${doc.number}`,
        body: `Bonjour,\n\nNous vous contactons au sujet de la facture ${doc.number} dont le règlement est attendu depuis ${daysLateLocal} jour(s).\n\nMerci de procéder au règlement dans les meilleurs délais.\n\nCordialement,\n${profile?.full_name ?? ''}`,
        urgency: 'medium',
      })
    } finally {
      setReminderLoading(false)
    }
  }

  function formatDate(d: string | null) {
    if (!d) return '—'
    try { return format(new Date(d), 'd MMMM yyyy', { locale: fr }) }
    catch { return d }
  }

  const headerOptions = {
    headerShown: true,
    headerBackTitle: 'Retour',
    headerTintColor: '#1a2744',
    headerStyle: { backgroundColor: '#fff' },
    headerShadowVisible: false,
    gestureEnabled: true,
  }

  if (loading) {
    return (
      <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Stack.Screen options={{ ...headerOptions, title: '' }} />
        <ActivityIndicator size="large" color="#1a2744" />
      </SafeAreaView>
    )
  }

  if (!doc) {
    return (
      <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Stack.Screen options={{ ...headerOptions, title: 'Document' }} />
        <Text style={{ fontSize: 16, color: '#6b7280', textAlign: 'center' }}>Document introuvable.</Text>
        <Button title="Retour" onPress={() => router.back()} style={{ marginTop: 16 }} />
      </SafeAreaView>
    )
  }

  const isInvoice = doc.type === 'invoice'
  const daysLate = doc.due_date ? Math.max(0, differenceInDays(new Date(), new Date(doc.due_date))) : 0
  const isOverdue = isInvoice && (doc.status === 'sent' || doc.status === 'overdue') && daysLate > 0

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <Stack.Screen options={{
        ...headerOptions,
        title: doc.number,
        headerRight: () => (
          <View style={{ flexDirection: 'row', gap: 8, marginRight: 4 }}>
            {actionLoading === 'duplicate' ? (
              <ActivityIndicator size="small" color="#1a2744" style={{ padding: 4 }} />
            ) : (
              <TouchableOpacity onPress={handleDuplicate} style={{ padding: 4 }}>
                <Feather name="copy" size={18} color="#6b7280" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleDelete} style={{ padding: 4 }}>
              <Feather name="trash-2" size={18} color="#ef4444" />
            </TouchableOpacity>
          </View>
        ),
      }} />

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>

        {/* ── Status timeline ── */}
        <StatusTimeline doc={doc} daysLate={daysLate} />

        {/* ── Contextual actions ── */}
        <View style={{ gap: 10, marginBottom: 14 }}>

          {/* Draft → send */}
          {doc.status === 'draft' && (
            <Button
              title="Marquer comme envoyé"
              onPress={() => handleStatusChange('sent', 'Envoyé')}
              loading={actionLoading === 'sent'}
              icon={<Feather name="send" size={16} color="#fff" />}
            />
          )}

          {/* Quote sent → accept / refuse */}
          {!isInvoice && doc.status === 'sent' && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Button
                  title="Accepté"
                  onPress={() => handleStatusChange('accepted', 'Accepté')}
                  loading={actionLoading === 'accepted'}
                  style={{ backgroundColor: '#059669' }}
                  icon={<Feather name="check" size={16} color="#fff" />}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title="Refusé"
                  onPress={() => handleStatusChange('rejected', 'Refusé')}
                  loading={actionLoading === 'rejected'}
                  variant="danger"
                />
              </View>
            </View>
          )}

          {/* Quote accepted → convert */}
          {!isInvoice && doc.status === 'accepted' && (
            <Button
              title="Convertir en facture"
              onPress={handleConvertToInvoice}
              loading={actionLoading === 'convert'}
              icon={<Feather name="arrow-right" size={16} color="#fff" />}
            />
          )}

          {/* Invoice sent (on time) → record payment */}
          {isInvoice && doc.status === 'sent' && !isOverdue && (
            <Button
              title="Enregistrer le paiement"
              onPress={() => setPaymentModalVisible(true)}
              icon={<Feather name="check-circle" size={16} color="#fff" />}
              style={{ backgroundColor: '#059669' }}
            />
          )}

          {/* Invoice overdue → remind + record payment */}
          {isOverdue && (
            <>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Rédiger une relance"
                    onPress={handleAIReminder}
                    icon={<Feather name="zap" size={16} color="#fff" />}
                    style={{ backgroundColor: '#d97706' }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Paiement reçu"
                    onPress={() => setPaymentModalVisible(true)}
                    icon={<Feather name="check-circle" size={16} color="#fff" />}
                    style={{ backgroundColor: '#059669' }}
                  />
                </View>
              </View>
              <TouchableOpacity onPress={handleRelance} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center' }}>
                <Feather name="mail" size={14} color="#9ca3af" />
                <Text style={{ fontSize: 12, color: '#9ca3af' }}>Relance manuelle par email</Text>
              </TouchableOpacity>
            </>
          )}

          {/* Payment links */}
          {isInvoice && (doc.status === 'sent' || doc.status === 'overdue') && (profile?.stripe_payment_link || profile?.paypal_me_link) && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {profile?.stripe_payment_link && (
                <View style={{ flex: 1 }}>
                  <Button title="Lien Stripe" onPress={handleCopyStripeLink} variant="secondary" icon={<Feather name="credit-card" size={16} color="#1a2744" />} />
                </View>
              )}
              {profile?.paypal_me_link && (
                <View style={{ flex: 1 }}>
                  <Button title="Lien PayPal" onPress={handleCopyPaypalLink} variant="secondary" icon={<Feather name="link" size={16} color="#1a2744" />} />
                </View>
              )}
            </View>
          )}

          {/* Factur-X badge for invoices */}
          {isInvoice && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
              <StatusBadge status={doc.status} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#d1fae5', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                <Feather name="check-circle" size={10} color="#0F6E56" />
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#0F6E56' }}>Factur-X ✓</Text>
              </View>
            </View>
          )}

          <Text style={{ fontSize: 11, color: '#9ca3af', textAlign: 'center', lineHeight: 16, marginTop: 2 }}>
            Les statuts sont mis à jour manuellement. Vous seul savez quand votre client a payé ou accepté.
          </Text>
        </View>

        {/* ── Client ── */}
        {doc.client && (
          <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#f0f0f0' }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>Client</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#111827' }}>{doc.client.name}</Text>
            {doc.client.address && <Text style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{doc.client.address}</Text>}
            {(doc.client.postal_code || doc.client.city) && (
              <Text style={{ fontSize: 13, color: '#6b7280' }}>{doc.client.postal_code} {doc.client.city}</Text>
            )}
            {doc.client.email && <Text style={{ fontSize: 13, color: '#6b7280' }}>{doc.client.email}</Text>}
          </View>
        )}

        {/* ── Dates ── */}
        <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#f0f0f0' }}>
          <Row label="Émis le" value={formatDate(doc.issue_date)} />
          {doc.due_date && (
            <Row label={isInvoice ? 'Échéance' : 'Valide jusqu\'au'} value={formatDate(doc.due_date)} />
          )}
          {doc.service_date && <Row label="Date prestation" value={formatDate(doc.service_date)} />}
          {doc.subject && <Row label="Objet" value={doc.subject} />}
        </View>

        {/* ── Lignes ── */}
        <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#f0f0f0' }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>Prestations</Text>
          {(doc.line_items ?? []).map((item, i) => (
            <View key={item.id ?? i} style={{
              paddingVertical: 10,
              borderBottomWidth: i < (doc.line_items?.length ?? 0) - 1 ? 1 : 0,
              borderBottomColor: '#f0f0f0',
            }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ flex: 1, fontSize: 14, color: '#111827', fontWeight: '500', marginRight: 8 }}>{item.description}</Text>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#1a2744' }}>
                  {formatCurrency(item.total_ht ?? item.quantity * item.unit_price)}
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
                {item.quantity} {item.unit} × {formatCurrency(item.unit_price)}
                {doc.tva_applicable && ` — TVA ${item.tva_rate}%`}
              </Text>
            </View>
          ))}

          <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f0f0f0' }}>
            {doc.discount_percent > 0 && (
              <Row label={`Remise (${doc.discount_percent}%)`} value={`- ${formatCurrency(doc.total_ht * doc.discount_percent / 100)}`} valueColor="#dc2626" />
            )}
            <Row label="Total HT" value={formatCurrency(doc.total_ht)} />
            {doc.tva_applicable && <Row label="TVA" value={formatCurrency(doc.total_tva)} />}
            {!doc.tva_applicable && (
              <Text style={{ fontSize: 11, color: '#9ca3af', fontStyle: 'italic', marginTop: 4 }}>TVA non applicable, art. 293 B du CGI</Text>
            )}
            <View style={{ backgroundColor: '#1a2744', borderRadius: 10, padding: 14, flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#fff' }}>
                {isInvoice ? (doc.tva_applicable ? 'TOTAL TTC' : 'TOTAL HT') : 'TOTAL DEVIS'}
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#fff' }}>
                {formatCurrency(doc.tva_applicable ? doc.total_ttc : doc.total_ht)}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Conditions ── */}
        {doc.payment_conditions && (
          <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#f0f0f0' }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>Conditions de règlement</Text>
            <Text style={{ fontSize: 13, color: '#6b7280', lineHeight: 18 }}>{doc.payment_conditions}</Text>
          </View>
        )}

        {/* ── PDF / Print ── */}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
          <View style={{ flex: 1 }}>
            <Button title="Exporter PDF" onPress={handleExportPDF} loading={actionLoading === 'pdf'} variant="secondary" icon={<Feather name="download" size={16} color="#1a2744" />} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title="Imprimer" onPress={handlePrint} loading={actionLoading === 'print'} variant="secondary" icon={<Feather name="printer" size={16} color="#1a2744" />} />
          </View>
        </View>
      </ScrollView>

      <AIReminderModal
        visible={reminderModalVisible}
        loading={reminderLoading}
        result={reminderResult}
        error={reminderError}
        clientEmail={doc.client?.email ?? null}
        onClose={() => setReminderModalVisible(false)}
        onRetry={handleAIReminder}
      />
      <PaymentModal
        visible={paymentModalVisible}
        totalAmount={doc.tva_applicable ? doc.total_ttc : doc.total_ht}
        onClose={() => setPaymentModalVisible(false)}
        onConfirm={handlePaymentConfirm}
      />
    </SafeAreaView>
  )
}

function Row({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
      <Text style={{ fontSize: 13, color: '#9ca3af' }}>{label}</Text>
      <Text style={{ fontSize: 13, fontWeight: '600', color: valueColor ?? '#111827', flex: 1, textAlign: 'right', marginLeft: 16 }}>{value}</Text>
    </View>
  )
}

function StatusTimeline({ doc, daysLate }: { doc: Document; daysLate: number }) {
  const isInvoice = doc.type === 'invoice'
  const isOverdue = isInvoice && (doc.status === 'overdue' || (doc.status === 'sent' && daysLate > 0))

  const invoiceSteps = [
    { key: 'draft', label: 'Brouillon' },
    { key: 'sent', label: isOverdue ? 'En retard' : 'Envoyé' },
    { key: 'paid', label: 'Payé' },
  ]

  const quoteSteps = [
    { key: 'draft', label: 'Brouillon' },
    { key: 'sent', label: 'Envoyé' },
    { key: 'decision', label: doc.status === 'rejected' ? 'Refusé' : 'Accepté' },
  ]

  const steps = isInvoice ? invoiceSteps : quoteSteps

  let currentStep = 0
  if (isInvoice) {
    if (doc.status === 'paid') currentStep = 2
    else if (doc.status === 'sent' || doc.status === 'overdue') currentStep = 1
  } else {
    if (doc.status === 'accepted' || doc.status === 'rejected') currentStep = 2
    else if (doc.status === 'sent') currentStep = 1
  }

  return (
    <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#f0f0f0' }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        {steps.map((step, i) => {
          const isPast = i < currentStep
          const isCurrent = i === currentStep
          const isRejected = !isInvoice && doc.status === 'rejected' && i === 2
          const isLate = isOverdue && i === 1

          let circleColor = 'transparent'
          let borderColor = '#d1d5db'
          let labelColor = '#9ca3af'
          let lineColor = '#e5e7eb'

          if (isPast) {
            circleColor = '#059669'; borderColor = '#059669'; labelColor = '#059669'; lineColor = '#059669'
          } else if (isCurrent) {
            if (isRejected) { circleColor = '#ef4444'; borderColor = '#ef4444'; labelColor = '#ef4444' }
            else if (isLate) { circleColor = '#d97706'; borderColor = '#d97706'; labelColor = '#d97706' }
            else { circleColor = '#1a2744'; borderColor = '#1a2744'; labelColor = '#1a2744' }
          }

          return (
            <React.Fragment key={step.key}>
              <View style={{ alignItems: 'center', minWidth: 56 }}>
                <View style={{
                  width: 28, height: 28, borderRadius: 14,
                  backgroundColor: (isPast || isCurrent) ? circleColor : 'transparent',
                  borderWidth: 2, borderColor,
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  {isPast && <Feather name="check" size={13} color="#fff" />}
                  {isCurrent && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' }} />}
                </View>
                <Text style={{
                  fontSize: 10, marginTop: 5, textAlign: 'center',
                  fontWeight: isCurrent ? '700' : '500',
                  color: labelColor, maxWidth: 60,
                }}>
                  {step.label}
                </Text>
              </View>
              {i < steps.length - 1 && (
                <View style={{ flex: 1, height: 2, marginTop: 13, backgroundColor: lineColor }} />
              )}
            </React.Fragment>
          )
        })}
      </View>
    </View>
  )
}
