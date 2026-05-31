import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import FactureDetailScreen from '../factures/[id]'

// Devis detail reuses the same component — document type is determined from the doc itself
export default function DevisDetailScreen() {
  return <FactureDetailScreen />
}
