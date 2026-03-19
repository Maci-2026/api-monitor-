import { supabase } from './supabase'
import { ApiProvider, BalanceRecord, UsageRecord } from '../types'

export async function getProviders(): Promise<ApiProvider[]> {
  const { data, error } = await supabase
    .from('api_providers')
    .select('*')
    .order('created_at', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function addProvider(p: Omit<ApiProvider, 'id' | 'created_at'>): Promise<ApiProvider> {
  const { data, error } = await supabase
    .from('api_providers')
    .insert(p)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteProvider(id: string): Promise<void> {
  const { error } = await supabase.from('api_providers').delete().eq('id', id)
  if (error) throw error
}

export async function saveBalance(
  provider_id: string,
  balance_usd: number | null,
  balance_raw: string | null
): Promise<void> {
  const { error } = await supabase.from('balance_records').insert({
    provider_id,
    balance_usd,
    balance_raw,
    checked_at: new Date().toISOString(),
  })
  if (error) throw error
}

export async function getLatestBalance(provider_id: string): Promise<BalanceRecord | null> {
  const { data } = await supabase
    .from('balance_records')
    .select('*')
    .eq('provider_id', provider_id)
    .order('checked_at', { ascending: false })
    .limit(1)
    .single()
  return data ?? null
}

export async function getBalanceHistory(provider_id: string, days = 7): Promise<BalanceRecord[]> {
  const since = new Date(Date.now() - days * 86400000).toISOString()
  const { data } = await supabase
    .from('balance_records')
    .select('*')
    .eq('provider_id', provider_id)
    .gte('checked_at', since)
    .order('checked_at', { ascending: true })
  return data ?? []
}

export async function addUsageRecord(r: Omit<UsageRecord, 'id' | 'recorded_at'>): Promise<void> {
  const { error } = await supabase.from('usage_records').insert({
    ...r,
    recorded_at: new Date().toISOString(),
  })
  if (error) throw error
}

export async function getUsageRecords(provider_id: string, limit = 50): Promise<UsageRecord[]> {
  const { data } = await supabase
    .from('usage_records')
    .select('*')
    .eq('provider_id', provider_id)
    .order('recorded_at', { ascending: false })
    .limit(limit)
  return data ?? []
}

export async function getTotalUsage(provider_id: string) {
  const { data } = await supabase
    .from('usage_records')
    .select('total_tokens, cost_usd')
    .eq('provider_id', provider_id)
  const records = data ?? []
  return {
    total_tokens: records.reduce((s, r) => s + (r.total_tokens ?? 0), 0),
    total_cost: records.reduce((s, r) => s + (r.cost_usd ?? 0), 0),
  }
}
