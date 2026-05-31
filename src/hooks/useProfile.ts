import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { Profile } from '../types'
import { useAuth } from '../context/AuthContext'

export function useProfile() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    fetchProfile()
  }, [user])

  async function fetchProfile(silent = false) {
    try {
      if (!silent) setLoading(true)
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user!.id)
        .single()
      if (error) throw error
      setProfile(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  async function updateProfile(updates: Partial<Profile>) {
    const { error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', user!.id)
    if (error) throw error
    setProfile(prev => prev ? { ...prev, ...updates } : null)
  }

  return { profile, loading, error, updateProfile, refetch: fetchProfile, silentRefetch: () => fetchProfile(true) }
}
