import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { DocumentType, LineItem } from '../../types'
import { useProfile } from '../../hooks/useProfile'
import { useClients } from '../../hooks/useClients'
import { useDocuments } from '../../hooks/useDocuments'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { LineItemRow } from './LineItemRow'
import { TotalsBlock } from './TotalsBlock'
import { SubjectSuggestions } from '../ai/SubjectSuggestions'
import { AISuggestLinesSheet } from '../ai/AISuggestLinesSheet'
import { aiAPI, LineSuggestion } from '../../hooks/useAI'
import {
  calculateTotals,
  getDueDate,
  getDefaultPaymentConditions,
} from '../../lib/document-utils'
import { exportDocumentPDF } from '../../lib/pdf'
import { format } from 'date-fns'

const DEFAULT_LINE: LineItem = {
  description: '',
  quantity: 1,
  unit: 'prestation',
  unit_price: 0,
  tva_rate: 20,
  position: 0,
}

interface DocumentFormProps {
  type: DocumentType
}

export function DocumentForm({ type }: DocumentFormProps) {
  const { profile } = useProfile()
  const { clients, refetch: refetchClients } = useClients()
  const { createDocument } = useDocuments(type)

  const [clientId, setClientId] = useState('')
  const [showClientPicker, setShowClientPicker] = useState(false)
  const [subject, setSubject] = useState('')
  const [issueDate, setIssueDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [dueDate, setDueDate] = useState('')
  const [serviceDate, setServiceDate] = useState('')
  const [notes, setNotes] = useState('')
  const [paymentConditions, setPaymentConditions] = useState('')
  const [tvaApplicable, setTvaApplicable] = useState(profile?.tva_applicable ?? false)
  const [discountPercent, setDiscountPercent] = useState(0)
  const [lineItems, setLineItems] = useState<LineItem[]>([{ ...DEFAULT_LINE }])
  const [saving, setSaving] = useState(false)
  const [savingPdf, setSavingPdf] = useState(false)
  const [clientError, setClientError] = useState(false)
  const [lineErrors, setLineErrors] = useState<Record<number, { description?: boolean; price?: boolean }>>({})
  const scrollRef = useRef<ScrollView>(null)

  // AI state
  const [showSubjectSuggestions, setShowSubjectSuggestions] = useState(false)
  const [subjectSuggestions, setSubjectSuggestions] = useState<string[]>([])
  const [subjectSuggestionsLoading, setSubjectSuggestionsLoading] = useState(false)
  const [subjectSuggestionsError, setSubjectSuggestionsError] = useState<string | null>(null)
  const [showLinesSheet, setShowLinesSheet] = useState(false)
  const [lineSuggestions, setLineSuggestions] = useState<LineSuggestion[]>([])
  const [lineSuggestionsLoading, setLineSuggestionsLoading] = useState(false)
  const [lineSuggestionsError, setLineSuggestionsError] = useState<string | null>(null)

  useFocusEffect(
    useCallback(() => {
      refetchClients()
    }, [])
  )

  useEffect(() => {
    if (profile) {
      setTvaApplicable(profile.tva_applicable)
      setDueDate(getDueDate(issueDate, profile.payment_terms))
      setPaymentConditions(getDefaultPaymentConditions(profile))
    }
  }, [profile])

  useEffect(() => {
    if (profile) {
      setDueDate(getDueDate(issueDate, profile.payment_terms))
    }
  }, [issueDate])

  const totals = useMemo(
    () => calculateTotals(lineItems, discountPercent, tvaApplicable),
    [lineItems, discountPercent, tvaApplicable]
  )

  const selectedClient = clients.find(c => c.id === clientId)

  function updateLineItem(index: number, updates: Partial<LineItem>) {
    setLineItems(prev => prev.map((item, i) => i === index ? { ...item, ...updates } : item))
    setLineErrors(prev => {
      if (!prev[index]) return prev
      const updated = { ...prev[index] }
      if (updates.description !== undefined) delete updated.description
      if (updates.unit_price !== undefined) delete updated.price
      if (Object.keys(updated).length === 0) {
        const next = { ...prev }
        delete next[index]
        return next
      }
      return { ...prev, [index]: updated }
    })
  }

  function addLineItem() {
    setLineItems(prev => [...prev, { ...DEFAULT_LINE, tva_rate: profile?.tva_rate ?? 20, position: prev.length }])
  }

  function removeLineItem(index: number) {
    setLineItems(prev => prev.filter((_, i) => i !== index))
  }

  async function fetchSubjectSuggestions() {
    if (subjectSuggestionsLoading) return
    setSubjectSuggestionsLoading(true)
    setSubjectSuggestionsError(null)
    setShowSubjectSuggestions(true)
    try {
      const result = await aiAPI.suggestSubject(
        selectedClient?.name ?? '',
        type,
        lineItems.filter(l => l.description.trim())
      )
      setSubjectSuggestions(result.subjects ?? [])
    } catch (e: any) {
      Alert.alert('Erreur IA', e?.message ?? 'Edge Function inaccessible')
      setSubjectSuggestions(['Développement web', 'Consulting informatique', 'Prestation de services'])
    } finally {
      setSubjectSuggestionsLoading(false)
    }
  }

  async function fetchLineSuggestions() {
    if (lineSuggestionsLoading) return
    setLineSuggestionsLoading(true)
    setLineSuggestionsError(null)
    setShowLinesSheet(true)
    try {
      const result = await aiAPI.suggestLines(
        selectedClient?.name ?? '',
        subject || '',
        lineItems.filter(l => l.description.trim())
      )
      setLineSuggestions(result.suggestions ?? [])
    } catch (e: any) {
      Alert.alert('Erreur IA', e?.message ?? 'Edge Function inaccessible')
      setLineSuggestions([
        { description: 'Développement logiciel', unit_price: 500, unit: 'jour', quantity: 1 },
        { description: 'Conseil et expertise', unit_price: 150, unit: 'heure', quantity: 2 },
        { description: 'Maintenance et support', unit_price: 80, unit: 'heure', quantity: 3 },
      ])
    } finally {
      setLineSuggestionsLoading(false)
    }
  }

  function insertLineSuggestion(s: LineSuggestion) {
    setLineItems(prev => [
      ...prev,
      {
        description: s.description,
        quantity: s.quantity,
        unit: s.unit,
        unit_price: s.unit_price,
        tva_rate: profile?.tva_rate ?? 20,
        position: prev.length,
      },
    ])
    setShowLinesSheet(false)
  }

  async function handleSave(exportPdf = false) {
    let hasError = false
    const newLineErrors: Record<number, { description?: boolean; price?: boolean }> = {}

    if (!clientId) {
      setClientError(true)
      hasError = true
    } else {
      setClientError(false)
    }

    const nonEmptyLines = lineItems.filter(l => l.description.trim() || l.unit_price > 0)
    if (nonEmptyLines.length === 0) {
      Alert.alert('Erreur', 'Ajoutez au moins une ligne de prestation.')
      return
    }

    lineItems.forEach((item, index) => {
      if (!item.description.trim() && item.unit_price === 0) return
      const errs: { description?: boolean; price?: boolean } = {}
      if (!item.description.trim()) { errs.description = true; hasError = true }
      if (item.unit_price <= 0) { errs.price = true; hasError = true }
      if (Object.keys(errs).length > 0) newLineErrors[index] = errs
    })

    setLineErrors(newLineErrors)

    if (hasError) {
      scrollRef.current?.scrollTo({ y: 0, animated: true })
      return
    }

    const linesToSave = lineItems.filter(l => l.description.trim() || l.unit_price > 0)
    exportPdf ? setSavingPdf(true) : setSaving(true)
    try {
      const doc = await createDocument(
        type,
        {
          client_id: clientId,
          subject: subject || null,
          issue_date: issueDate,
          due_date: dueDate || null,
          service_date: serviceDate || null,
          notes: notes || null,
          payment_conditions: paymentConditions || null,
          tva_applicable: tvaApplicable,
          discount_percent: discountPercent,
          status: 'draft',
        } as any,
        linesToSave,
        profile
      )

      if (exportPdf && profile) {
        const fullDoc = { ...doc, client: selectedClient, line_items: linesToSave }
        await exportDocumentPDF(fullDoc as any, profile)
      }

      router.replace(type === 'invoice' ? '/(app)/factures' : '/(app)/devis')
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      setSaving(false)
      setSavingPdf(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#f8fafc' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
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
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12 }}>
          <Feather name="x" size={22} color="#6b7280" />
        </TouchableOpacity>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: '700', color: '#1a2744' }}>
          {type === 'invoice' ? 'Nouvelle facture' : 'Nouveau devis'}
        </Text>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ padding: 20, paddingBottom: 160 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Section Client */}
        <SectionTitle title="Client" icon="user" />
        <TouchableOpacity
          onPress={() => setShowClientPicker(!showClientPicker)}
          style={{
            backgroundColor: '#fff',
            borderRadius: 10,
            padding: 14,
            borderWidth: 1.5,
            borderColor: clientError ? '#ef4444' : clientId ? '#1a2744' : '#e5e7eb',
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: clientError ? 4 : 8,
          }}
        >
          <Text style={{ flex: 1, fontSize: 15, color: clientId ? '#111827' : '#9ca3af' }}>
            {selectedClient?.name ?? 'Sélectionner un client...'}
          </Text>
          <Feather name={showClientPicker ? 'chevron-up' : 'chevron-down'} size={18} color="#6b7280" />
        </TouchableOpacity>
        {clientError && (
          <Text style={{ fontSize: 12, color: '#ef4444', marginBottom: 8 }}>Sélectionnez un client</Text>
        )}

        {showClientPicker && (
          <View style={{
            backgroundColor: '#fff',
            borderRadius: 10,
            borderWidth: 1,
            borderColor: '#e5e7eb',
            marginBottom: 12,
            overflow: 'hidden',
          }}>
            <TouchableOpacity
              onPress={() => { setClientId(''); setShowClientPicker(false) }}
              style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' }}
            >
              <Text style={{ fontSize: 14, color: '#9ca3af' }}>Aucun client</Text>
            </TouchableOpacity>
            {clients.map(c => (
              <TouchableOpacity
                key={c.id}
                onPress={() => { setClientId(c.id); setShowClientPicker(false); setClientError(false) }}
                style={{
                  padding: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: '#f0f0f0',
                  backgroundColor: c.id === clientId ? '#f0f4ff' : '#fff',
                }}
              >
                <Text style={{ fontSize: 14, color: '#111827', fontWeight: c.id === clientId ? '600' : '400' }}>
                  {c.name}
                </Text>
                {c.email && <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{c.email}</Text>}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              onPress={() => { setShowClientPicker(false); router.push('/(app)/clients/new') }}
              style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f8fafc' }}
            >
              <Feather name="plus" size={14} color="#1a2744" />
              <Text style={{ fontSize: 14, color: '#1a2744', fontWeight: '600' }}>Nouveau client</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Section Informations */}
        <SectionTitle title="Informations" icon="info" />
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Input
                label="Objet"
                value={subject}
                onChangeText={t => { setSubject(t); setShowSubjectSuggestions(false) }}
                placeholder="Ex: Développement site web, Consulting..."
              />
            </View>
            <TouchableOpacity
              onPress={fetchSubjectSuggestions}
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                backgroundColor: '#ede9fe',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
              }}
            >
              <Text style={{ fontSize: 20 }}>✨</Text>
            </TouchableOpacity>
          </View>
          {showSubjectSuggestions && (
            <SubjectSuggestions
              suggestions={subjectSuggestions}
              loading={subjectSuggestionsLoading}
              error={subjectSuggestionsError}
              onSelect={s => { setSubject(s); setShowSubjectSuggestions(false) }}
              onDismiss={() => setShowSubjectSuggestions(false)}
              onRetry={fetchSubjectSuggestions}
            />
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Input
              label="Date d'émission"
              value={issueDate}
              onChangeText={setIssueDate}
              placeholder="yyyy-mm-dd"
              required
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label={type === 'invoice' ? "Date d'échéance" : "Validité jusqu'au"}
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="yyyy-mm-dd"
            />
          </View>
        </View>
        <Input
          label="Date de prestation"
          value={serviceDate}
          onChangeText={setServiceDate}
          placeholder="yyyy-mm-dd"
        />

        {/* Section Prestations */}
        <SectionTitle title="Prestations" icon="list" />
        {lineItems.map((item, index) => (
          <LineItemRow
            key={index}
            item={item}
            onChange={updates => updateLineItem(index, updates)}
            onDelete={() => removeLineItem(index)}
            tvaApplicable={tvaApplicable}
            errors={lineErrors[index]}
          />
        ))}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
          <TouchableOpacity
            onPress={addLineItem}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: 14,
              borderRadius: 10,
              borderWidth: 1.5,
              borderColor: '#1a2744',
              borderStyle: 'dashed',
            }}
          >
            <Feather name="plus" size={16} color="#1a2744" />
            <Text style={{ fontSize: 14, color: '#1a2744', fontWeight: '600' }}>Ajouter une ligne</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={fetchLineSuggestions}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              padding: 14,
              borderRadius: 10,
              backgroundColor: '#ede9fe',
            }}
          >
            <Text style={{ fontSize: 16 }}>✨</Text>
            <Text style={{ fontSize: 13, color: '#7c3aed', fontWeight: '700' }}>IA</Text>
          </TouchableOpacity>
        </View>

        {/* Totaux */}
        <TotalsBlock
          totals={totals}
          tvaApplicable={tvaApplicable}
          discountPercent={discountPercent}
          isInvoice={type === 'invoice'}
        />

        {/* Section Options */}
        <SectionTitle title="Options" icon="sliders" />
        <View style={{
          backgroundColor: '#fff',
          borderRadius: 12,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e5e7eb',
          marginBottom: 16,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#111827' }}>TVA applicable</Text>
              <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
                Affiche la TVA sur le document
              </Text>
            </View>
            <Switch
              value={tvaApplicable}
              onValueChange={setTvaApplicable}
              trackColor={{ true: '#1a2744', false: '#e5e7eb' }}
              thumbColor="#fff"
            />
          </View>
          <Input
            label="Remise (%)"
            value={String(discountPercent)}
            onChangeText={t => setDiscountPercent(parseFloat(t) || 0)}
            keyboardType="decimal-pad"
            hint="Entrez 0 pour aucune remise"
          />
        </View>

        <Input
          label="Conditions de règlement"
          value={paymentConditions}
          onChangeText={setPaymentConditions}
          placeholder="Conditions de paiement..."
          multiline
          numberOfLines={4}
          style={{ minHeight: 80, textAlignVertical: 'top' }}
        />

        <Input
          label="Notes internes"
          value={notes}
          onChangeText={setNotes}
          placeholder="Notes (non affichées sur le document)..."
          multiline
          numberOfLines={3}
          style={{ minHeight: 60, textAlignVertical: 'top' }}
        />
      </ScrollView>

      <AISuggestLinesSheet
        visible={showLinesSheet}
        loading={lineSuggestionsLoading}
        suggestions={lineSuggestions}
        error={lineSuggestionsError}
        onClose={() => setShowLinesSheet(false)}
        onInsert={insertLineSuggestion}
        onRetry={fetchLineSuggestions}
      />

      {/* Bottom Actions */}
      <View style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        gap: 10,
      }}>
        <Button
          title={`Créer et exporter PDF`}
          onPress={() => handleSave(true)}
          loading={savingPdf}
          disabled={saving}
          icon={<Feather name="download" size={16} color="#fff" />}
        />
        <Button
          title={`Enregistrer en brouillon`}
          onPress={() => handleSave(false)}
          loading={saving}
          disabled={savingPdf}
          variant="secondary"
          icon={<Feather name="save" size={16} color="#1a2744" />}
        />
      </View>
    </KeyboardAvoidingView>
  )
}

function SectionTitle({ title, icon }: { title: string; icon: keyof typeof Feather.glyphMap }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12, marginTop: 8 }}>
      <Feather name={icon} size={15} color="#1a2744" />
      <Text style={{ fontSize: 16, fontWeight: '700', color: '#1a2744' }}>{title}</Text>
    </View>
  )
}
