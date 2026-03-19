export interface ApiProvider {
  id: string
  name: string
  base_url: string
  api_key: string
  provider_type: 'openai' | 'anthropic' | 'gemini' | 'custom'
  created_at: string
}

export interface UsageRecord {
  id: string
  provider_id: string
  model: string
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  cost_usd: number | null
  recorded_at: string
}

export interface BalanceRecord {
  id: string
  provider_id: string
  balance_usd: number | null
  balance_raw: string | null
  checked_at: string
}

export interface ProviderWithStats extends ApiProvider {
  latest_balance: BalanceRecord | null
  total_tokens_used: number
  total_cost: number
}
