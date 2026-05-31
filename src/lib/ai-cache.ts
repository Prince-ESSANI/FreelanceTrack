import AsyncStorage from '@react-native-async-storage/async-storage'

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

export async function getCached<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(`ai_cache_${key}`)
    if (!raw) return null
    const entry: CacheEntry<T> = JSON.parse(raw)
    if (Date.now() - entry.timestamp > entry.ttl) {
      await AsyncStorage.removeItem(`ai_cache_${key}`)
      return null
    }
    return entry.data
  } catch {
    return null
  }
}

export async function setCached<T>(key: string, data: T, ttlMs: number): Promise<void> {
  const entry: CacheEntry<T> = { data, timestamp: Date.now(), ttl: ttlMs }
  await AsyncStorage.setItem(`ai_cache_${key}`, JSON.stringify(entry))
}

export async function clearCached(key: string): Promise<void> {
  await AsyncStorage.removeItem(`ai_cache_${key}`)
}

export const AI_CACHE_TTL = {
  CLIENT_RISK: 24 * 60 * 60 * 1000,
  MONTHLY_DIGEST: 12 * 60 * 60 * 1000,
  SUBJECT_SUGGESTIONS: 5 * 60 * 1000,
}
