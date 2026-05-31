import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { Client } from '../types'
import { useAuth } from '../context/AuthContext'

export function useClients() {
  const { user } = useAuth()
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchClients = useCallback(async () => {
    if (!user) return
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('user_id', user.id)
        .order('name')
      if (error) throw error
      setClients(data ?? [])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { fetchClients() }, [fetchClients])

  async function createClient(data: Omit<Client, 'id' | 'user_id' | 'created_at' | 'updated_at'>) {
    const { data: created, error } = await supabase
      .from('clients')
      .insert({ ...data, user_id: user!.id })
      .select()
      .single()
    if (error) throw error
    setClients(prev => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)))
    return created
  }

  async function updateClient(id: string, updates: Partial<Client>) {
    const { error } = await supabase
      .from('clients')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error
    setClients(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c))
  }

  async function deleteClient(id: string) {
    const { error } = await supabase.from('clients').delete().eq('id', id)
    if (error) throw error
    setClients(prev => prev.filter(c => c.id !== id))
  }

  return { clients, loading, error, createClient, updateClient, deleteClient, refetch: fetchClients }
}
