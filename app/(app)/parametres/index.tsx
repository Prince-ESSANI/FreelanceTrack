import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Feather } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import * as Sharing from 'expo-sharing'
import { Image } from 'react-native'
import { router } from 'expo-router'
import { useProfile } from '../../../src/hooks/useProfile'
import { useAuth } from '../../../src/context/AuthContext'
import { Input } from '../../../src/components/ui/Input'
import { Button } from '../../../src/components/ui/Button'
import { supabase } from '../../../src/lib/supabase'
import { File, Paths } from 'expo-file-system'
import { Profile } from '../../../src/types'

function completionScore(profile: Profile | null): number {
  if (!profile) return 0
  const fields: (keyof Profile)[] = [
    'full_name', 'siret', 'address', 'city', 'postal_code', 'email',
  ]
  const filled = fields.filter(f => profile[f] && String(profile[f]).trim() !== '').length
  return Math.round((filled / fields.length) * 100)
}

const SIRET_RE = /^\d{14}$/
const IBAN_RE = /^[A-Z]{2}\d{2}[A-Z0-9]{1,30}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ParametresScreen() {
  const { profile, loading, updateProfile } = useProfile()
  const { signOut, user } = useAuth()

  const [fullName, setFullName] = useState('')
  const [siret, setSiret] = useState('')
  const [address, setAddress] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [city, setCity] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [tvaNumber, setTvaNumber] = useState('')
  const [tvaApplicable, setTvaApplicable] = useState(false)
  const [tvaRate, setTvaRate] = useState('20')
  const [iban, setIban] = useState('')
  const [paymentTerms, setPaymentTerms] = useState('30')
  const [latePaymentRate, setLatePaymentRate] = useState('3')
  const [recoveryFee, setRecoveryFee] = useState('40')
  const [invoicePrefix, setInvoicePrefix] = useState('FAC')
  const [quotePrefix, setQuotePrefix] = useState('DEV')
  const [stripePaymentLink, setStripePaymentLink] = useState('')
  const [paypalEmail, setPaypalEmail] = useState('')
  const [paypalMeLink, setPaypalMeLink] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '')
      setSiret(profile.siret ?? '')
      setAddress(profile.address ?? '')
      setPostalCode(profile.postal_code ?? '')
      setCity(profile.city ?? '')
      setEmail(profile.email ?? '')
      setPhone(profile.phone ?? '')
      setTvaNumber(profile.tva_number ?? '')
      setTvaApplicable(profile.tva_applicable)
      setTvaRate(String(profile.tva_rate))
      setIban(profile.iban ?? '')
      setPaymentTerms(String(profile.payment_terms))
      setLatePaymentRate(String(profile.late_payment_rate))
      setRecoveryFee(String(profile.recovery_fee))
      setInvoicePrefix(profile.invoice_prefix)
      setQuotePrefix(profile.quote_prefix)
      setStripePaymentLink(profile.stripe_payment_link ?? '')
      setPaypalEmail(profile.paypal_email ?? '')
      setPaypalMeLink(profile.paypal_me_link ?? '')
    }
  }, [profile])

  async function handleSave() {
    // Validation
    if (siret && !SIRET_RE.test(siret.replace(/\s/g, ''))) {
      Alert.alert('SIRET invalide', 'Le SIRET doit contenir exactement 14 chiffres.')
      return
    }
    if (iban && !IBAN_RE.test(iban.replace(/\s/g, '').toUpperCase())) {
      Alert.alert('IBAN invalide', 'Format attendu : FR76 xxxx... (2 lettres + 2 chiffres + jusqu\'à 30 caractères)')
      return
    }
    if (email && !EMAIL_RE.test(email)) {
      Alert.alert('Email invalide', 'Vérifiez le format de votre adresse email.')
      return
    }

    setSaving(true)
    try {
      await updateProfile({
        full_name: fullName,
        siret,
        address,
        postal_code: postalCode,
        city,
        email,
        phone: phone || null,
        tva_number: tvaNumber || null,
        tva_applicable: tvaApplicable,
        tva_rate: parseFloat(tvaRate) || 20,
        iban: iban || null,
        payment_terms: parseInt(paymentTerms) || 30,
        late_payment_rate: parseFloat(latePaymentRate) || 3,
        recovery_fee: parseFloat(recoveryFee) || 40,
        invoice_prefix: invoicePrefix || 'FAC',
        quote_prefix: quotePrefix || 'DEV',
        stripe_payment_link: stripePaymentLink || null,
        paypal_email: paypalEmail || null,
        paypal_me_link: paypalMeLink || null,
      })
      Alert.alert('Succès', 'Profil mis à jour.')
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handlePickLogo() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 2],
      quality: 0.8,
    })
    if (result.canceled) return

    setUploadingLogo(true)
    try {
      const asset = result.assets[0]
      const filename = `${user!.id}/logo_${Date.now()}.jpg`
      const response = await fetch(asset.uri)
      const blob = await response.blob()

      const { error } = await supabase.storage
        .from('logos')
        .upload(filename, blob, { contentType: 'image/jpeg', upsert: true })
      if (error) throw error

      const { data: { publicUrl } } = supabase.storage.from('logos').getPublicUrl(filename)
      await updateProfile({ logo_url: publicUrl })
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      setUploadingLogo(false)
    }
  }

  async function handleSignOut() {
    Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnecter', style: 'destructive', onPress: signOut },
    ])
  }

  async function handleExportData() {
    if (!user) return
    setExporting(true)
    try {
      const [profileRes, clientsRes, docsRes, linesRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('clients').select('*').eq('user_id', user.id),
        supabase.from('documents').select('*').eq('user_id', user.id),
        supabase.from('line_items').select('*'),
      ])

      const exportData = {
        exported_at: new Date().toISOString(),
        profile: profileRes.data,
        clients: clientsRes.data ?? [],
        documents: docsRes.data ?? [],
        line_items: linesRes.data ?? [],
      }

      const json = JSON.stringify(exportData, null, 2)
      const filename = `freelancetrack_export_${Date.now()}.json`
      const file = new File(Paths.cache, filename)
      file.create({ overwrite: true })
      file.write(json)

      const canShare = await Sharing.isAvailableAsync()
      if (canShare) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Exporter mes données',
        })
      } else {
        Alert.alert('Export prêt', `Fichier créé : ${filename}`)
      }
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      setExporting(false)
    }
  }

  async function handleDeleteAccount() {
    Alert.alert(
      'Supprimer mon compte',
      'Cette action est irréversible. Toutes vos données (factures, clients, profil) seront supprimées définitivement.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer définitivement',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Confirmation finale',
              'Êtes-vous absolument certain ? Tapez "SUPPRIMER" pour confirmer.',
              [
                { text: 'Annuler', style: 'cancel' },
                {
                  text: 'Oui, supprimer',
                  style: 'destructive',
                  onPress: async () => {
                    setDeleting(true)
                    try {
                      if (!user) return
                      await supabase.from('line_items').delete().in(
                        'document_id',
                        (await supabase.from('documents').select('id').eq('user_id', user.id)).data?.map(d => d.id) ?? []
                      )
                      await supabase.from('documents').delete().eq('user_id', user.id)
                      await supabase.from('clients').delete().eq('user_id', user.id)
                      await supabase.from('profiles').delete().eq('id', user.id)
                      await signOut()
                    } catch (e: any) {
                      Alert.alert('Erreur', e.message)
                    } finally {
                      setDeleting(false)
                    }
                  },
                },
              ]
            )
          },
        },
      ]
    )
  }

  const score = completionScore(profile)

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#1a2744" />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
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
          {router.canGoBack() && (
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12 }}>
              <Feather name="arrow-left" size={22} color="#1a2744" />
            </TouchableOpacity>
          )}
          <Text style={{ flex: 1, fontSize: 22, fontWeight: '800', color: '#1a2744' }}>Paramètres</Text>
          <TouchableOpacity onPress={handleSignOut} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Feather name="log-out" size={18} color="#ef4444" />
            <Text style={{ fontSize: 14, color: '#ef4444', fontWeight: '600' }}>Déconnexion</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Completion */}
          <View style={{
            backgroundColor: score === 100 ? '#d1fae5' : '#fef3c7',
            borderRadius: 12,
            padding: 14,
            marginBottom: 20,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}>
            <View style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: score === 100 ? '#0F6E56' : '#d97706',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff' }}>{score}%</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: score === 100 ? '#065f46' : '#92400e' }}>
                {score === 100 ? 'Profil complet ✓' : 'Profil incomplet'}
              </Text>
              <Text style={{ fontSize: 12, color: score === 100 ? '#065f46' : '#92400e', marginTop: 2 }}>
                {score === 100
                  ? 'Vos documents seront conformes à la loi française.'
                  : 'Complétez votre profil pour créer des documents conformes.'}
              </Text>
            </View>
          </View>

          {/* Logo */}
          <SectionHeader title="Logo" />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 }}>
            <View style={{
              width: 72,
              height: 72,
              borderRadius: 12,
              backgroundColor: '#f0f0f0',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: '#e5e7eb',
            }}>
              {profile?.logo_url ? (
                <Image source={{ uri: profile.logo_url }} style={{ width: 72, height: 72 }} resizeMode="contain" />
              ) : (
                <Feather name="image" size={28} color="#9ca3af" />
              )}
            </View>
            <Button
              title={uploadingLogo ? 'Chargement...' : 'Choisir un logo'}
              onPress={handlePickLogo}
              loading={uploadingLogo}
              variant="secondary"
              size="sm"
              icon={<Feather name="upload" size={14} color="#1a2744" />}
            />
          </View>

          {/* Identité */}
          <SectionHeader title="Identité" />
          <Input label="Nom complet / Raison sociale" value={fullName} onChangeText={setFullName} placeholder="Jean Dupont" required />
          <Input label="Email professionnel" value={email} onChangeText={setEmail} placeholder="jean@dupont.fr" keyboardType="email-address" autoCapitalize="none" required />
          <Input label="Téléphone" value={phone} onChangeText={setPhone} placeholder="+33 6 00 00 00 00" keyboardType="phone-pad" />

          {/* Coordonnées */}
          <SectionHeader title="Coordonnées" />
          <Input label="Adresse" value={address} onChangeText={setAddress} placeholder="12 rue de la Paix" required />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 0.4 }}>
              <Input label="Code postal" value={postalCode} onChangeText={setPostalCode} placeholder="75001" keyboardType="numeric" maxLength={5} required />
            </View>
            <View style={{ flex: 0.6 }}>
              <Input label="Ville" value={city} onChangeText={setCity} placeholder="Paris" required />
            </View>
          </View>

          {/* Informations légales */}
          <SectionHeader title="Informations légales" />
          <Input label="SIRET" value={siret} onChangeText={setSiret} placeholder="14 chiffres" keyboardType="numeric" maxLength={14} required />

          <View style={{
            backgroundColor: '#fff',
            borderRadius: 12,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e5e7eb',
            marginBottom: 16,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: '#111827' }}>Assujetti à la TVA</Text>
                <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
                  Désactivez si micro-entrepreneur sous le seuil
                </Text>
              </View>
              <Switch
                value={tvaApplicable}
                onValueChange={setTvaApplicable}
                trackColor={{ true: '#1a2744', false: '#e5e7eb' }}
                thumbColor="#fff"
              />
            </View>
          </View>

          {tvaApplicable && (
            <>
              <Input label="Numéro de TVA intracommunautaire" value={tvaNumber} onChangeText={setTvaNumber} placeholder="FR 12 345678901" autoCapitalize="characters" />
              <Input label="Taux de TVA par défaut (%)" value={tvaRate} onChangeText={setTvaRate} keyboardType="decimal-pad" />
            </>
          )}

          {/* Facturation */}
          <SectionHeader title="Facturation" />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Input label="Préfixe facture" value={invoicePrefix} onChangeText={setInvoicePrefix} placeholder="FAC" autoCapitalize="characters" hint="Ex: FAC → FAC-2025-0001" />
            </View>
            <View style={{ flex: 1 }}>
              <Input label="Préfixe devis" value={quotePrefix} onChangeText={setQuotePrefix} placeholder="DEV" autoCapitalize="characters" hint="Ex: DEV → DEV-2025-0001" />
            </View>
          </View>
          <Input label="Délai de paiement (jours)" value={paymentTerms} onChangeText={setPaymentTerms} keyboardType="numeric" hint="Utilisé pour calculer la date d'échéance" />
          <Input label="Taux pénalités de retard (% par an)" value={latePaymentRate} onChangeText={setLatePaymentRate} keyboardType="decimal-pad" />
          <Input label="Indemnité forfaitaire de recouvrement (€)" value={recoveryFee} onChangeText={setRecoveryFee} keyboardType="decimal-pad" />

          {/* IBAN */}
          <SectionHeader title="Coordonnées bancaires" />
          <Input label="IBAN" value={iban} onChangeText={setIban} placeholder="FR76 0000 0000 0000 0000 0000 000" autoCapitalize="characters" hint="Apparaît sur vos factures" />

          {/* Paiements en ligne */}
          <SectionHeader title="Paiements en ligne" />
          <Input
            label="Lien Stripe"
            value={stripePaymentLink}
            onChangeText={setStripePaymentLink}
            placeholder="https://buy.stripe.com/xxxx"
            autoCapitalize="none"
            keyboardType="url"
            hint="Crée ton lien sur dashboard.stripe.com → Payment Links"
          />
          <Input
            label="Email PayPal"
            value={paypalEmail}
            onChangeText={setPaypalEmail}
            placeholder="tonmail@email.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Input
            label="Lien PayPal.me"
            value={paypalMeLink}
            onChangeText={setPaypalMeLink}
            placeholder="https://paypal.me/tonnom"
            autoCapitalize="none"
            keyboardType="url"
          />

          {/* Conformité 2026 */}
          <SectionHeader title="Conformité 2026" />
          <View style={{
            backgroundColor: '#eff6ff',
            borderRadius: 14,
            padding: 16,
            borderWidth: 1,
            borderColor: '#bfdbfe',
            marginBottom: 8,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <View style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: '#dbeafe',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Text style={{ fontSize: 16 }}>🇪🇺</Text>
              </View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e40af' }}>Factur-X activé</Text>
            </View>
            <Text style={{ fontSize: 13, color: '#1e40af', lineHeight: 20, marginBottom: 12 }}>
              Vos factures incluent automatiquement le format Factur-X requis par la réforme française de facturation électronique 2026-2027.
            </Text>
            <Text style={{ fontSize: 12, color: '#3b82f6', lineHeight: 18, marginBottom: 12 }}>
              À chaque export PDF, un fichier XML structuré (norme EN 16931) est proposé pour votre comptable ou logiciel de gestion.
            </Text>
            <TouchableOpacity
              onPress={() => Linking.openURL('https://www.impots.gouv.fr/facturation-electronique-entre-assujettis-la-tva')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#2563eb', textDecorationLine: 'underline' }}>
                En savoir plus — FAQ DGFiP
              </Text>
            </TouchableOpacity>
          </View>

          {/* Confidentialité & RGPD */}
          <SectionHeader title="Confidentialité & RGPD" />
          <TouchableOpacity
            onPress={() => router.push('/(app)/parametres/confidentialite' as any)}
            style={{
              backgroundColor: '#fff', borderRadius: 12, padding: 16,
              borderWidth: 1, borderColor: '#e5e7eb', marginBottom: 10,
              flexDirection: 'row', alignItems: 'center', gap: 12,
            }}
          >
            <Feather name="shield" size={18} color="#1a2744" />
            <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: '#111827' }}>Politique de confidentialité</Text>
            <Feather name="chevron-right" size={16} color="#9ca3af" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleExportData}
            disabled={exporting}
            style={{
              backgroundColor: '#fff', borderRadius: 12, padding: 16,
              borderWidth: 1, borderColor: '#e5e7eb', marginBottom: 10,
              flexDirection: 'row', alignItems: 'center', gap: 12,
              opacity: exporting ? 0.6 : 1,
            }}
          >
            <Feather name="download" size={18} color="#0F6E56" />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#111827' }}>
                {exporting ? 'Export en cours...' : 'Exporter mes données (RGPD)'}
              </Text>
              <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>Télécharger toutes mes données en JSON</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleDeleteAccount}
            disabled={deleting}
            style={{
              backgroundColor: '#fff', borderRadius: 12, padding: 16,
              borderWidth: 1, borderColor: '#fecaca', marginBottom: 24,
              flexDirection: 'row', alignItems: 'center', gap: 12,
              opacity: deleting ? 0.6 : 1,
            }}
          >
            <Feather name="trash-2" size={18} color="#ef4444" />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#ef4444' }}>
                {deleting ? 'Suppression...' : 'Supprimer mon compte'}
              </Text>
              <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>Action irréversible — toutes vos données seront effacées</Text>
            </View>
          </TouchableOpacity>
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
            title="Enregistrer les modifications"
            onPress={handleSave}
            loading={saving}
            icon={<Feather name="save" size={16} color="#fff" />}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function SectionHeader({ title }: { title: string }) {
  return (
    <Text style={{
      fontSize: 13,
      fontWeight: '700',
      color: '#9ca3af',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 12,
      marginTop: 8,
    }}>
      {title}
    </Text>
  )
}
