import { useEffect } from 'react'
import { View, ActivityIndicator } from 'react-native'
import { router } from 'expo-router'
import { useAuth } from '../src/context/AuthContext'

export default function Index() {
  const { session, loading } = useAuth()

  useEffect(() => {
    if (loading) return
    if (session) {
      router.replace('/(app)')
    } else {
      router.replace('/(auth)/login')
    }
  }, [session, loading])

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1a2744' }}>
      <ActivityIndicator size="large" color="#ffffff" />
    </View>
  )
}
