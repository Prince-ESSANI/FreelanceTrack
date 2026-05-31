import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Stack } from 'expo-router'
import { DocumentForm } from '../../../src/components/document/DocumentForm'

export default function NewFactureScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: true }} />
      <DocumentForm type="invoice" />
    </SafeAreaView>
  )
}
