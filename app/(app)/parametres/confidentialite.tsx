import React from 'react'
import { View, Text, ScrollView, TouchableOpacity, Linking } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Feather } from '@expo/vector-icons'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 24 }}>
      <Text style={{ fontSize: 15, fontWeight: '700', color: '#1a2744', marginBottom: 10 }}>{title}</Text>
      {children}
    </View>
  )
}

function P({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontSize: 13, color: '#4b5563', lineHeight: 20, marginBottom: 6 }}>{children}</Text>
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
      <Text style={{ fontSize: 13, color: '#9ca3af', marginTop: 1 }}>•</Text>
      <Text style={{ fontSize: 13, color: '#4b5563', lineHeight: 20, flex: 1 }}>{text}</Text>
    </View>
  )
}

export default function ConfidentialiteScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 20, paddingVertical: 16,
        backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
      }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12 }}>
          <Feather name="arrow-left" size={22} color="#1a2744" />
        </TouchableOpacity>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: '800', color: '#1a2744' }}>Politique de confidentialité</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <P>Dernière mise à jour : {new Date().getFullYear()}</P>

        <Section title="1. Responsable du traitement">
          <P>FreelanceTrack — [À compléter par le développeur]</P>
        </Section>

        <Section title="2. Données collectées">
          <Bullet text="Données de compte : email, mot de passe (chiffré par Supabase Auth)" />
          <Bullet text="Données professionnelles : SIRET, adresse, informations de facturation" />
          <Bullet text="Données clients : nom, email, adresse (données que vous saisissez)" />
          <Bullet text="Données d'utilisation : logs de connexion" />
        </Section>

        <Section title="3. Base légale (RGPD Art. 6)">
          <Bullet text="Exécution du contrat (abonnement)" />
          <Bullet text="Intérêt légitime (amélioration du service)" />
          <Bullet text="Consentement (communications marketing)" />
        </Section>

        <Section title="4. Durée de conservation">
          <Bullet text="Données de compte : durée de l'abonnement + 3 ans" />
          <Bullet text="Données de facturation : 10 ans (obligation légale comptable)" />
        </Section>

        <Section title="5. Vos droits (RGPD Art. 15–22)">
          <Bullet text="Droit d'accès → Paramètres → Exporter mes données" />
          <Bullet text="Droit de rectification → Paramètres → Modifier le profil" />
          <Bullet text="Droit à l'effacement → Paramètres → Supprimer mon compte" />
          <Bullet text="Droit à la portabilité → Export JSON" />
        </Section>

        <Section title="6. Hébergement">
          <P>Données hébergées sur Supabase (AWS eu-west-1, Irlande) conformément au RGPD européen.</P>
        </Section>

        <Section title="7. Contact DPO">
          <TouchableOpacity onPress={() => Linking.openURL('mailto:contact@freelancetrack.app')}>
            <Text style={{ fontSize: 13, color: '#2563eb', textDecorationLine: 'underline' }}>
              contact@freelancetrack.app — À compléter
            </Text>
          </TouchableOpacity>
        </Section>
      </ScrollView>
    </SafeAreaView>
  )
}
