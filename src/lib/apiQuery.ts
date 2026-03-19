import { ApiProvider } from '../types'

export interface QueryResult {
  balance_usd: number | null
  balance_raw: string | null
  error?: string
}

// 查询 OpenAI 兼容接口余额（大多数中转站都支持）
async function queryOpenAIBalance(provider: ApiProvider): Promise<QueryResult> {
  try {
    const res = await fetch(`${provider.base_url}/dashboard/billing/credit_grants`, {
      headers: { Authorization: `Bearer ${provider.api_key}` },
    })
    if (res.ok) {
      const data = await res.json()
      const balance = data.total_available ?? data.balance ?? null
      return { balance_usd: balance, balance_raw: JSON.stringify(data) }
    }
    // 尝试 /v1/dashboard/billing/subscription
    const res2 = await fetch(`${provider.base_url}/v1/dashboard/billing/credit_grants`, {
      headers: { Authorization: `Bearer ${provider.api_key}` },
    })
    if (res2.ok) {
      const data = await res2.json()
      const balance = data.total_available ?? data.balance ?? null
      return { balance_usd: balance, balance_raw: JSON.stringify(data) }
    }
    return { balance_usd: null, balance_raw: null, error: `HTTP ${res.status}` }
  } catch (e: any) {
    return { balance_usd: null, balance_raw: null, error: e.message }
  }
}

// 查询 Anthropic 余额
async function queryAnthropicBalance(provider: ApiProvider): Promise<QueryResult> {
  try {
    const res = await fetch('https://api.anthropic.com/v1/usage', {
      headers: {
        'x-api-key': provider.api_key,
        'anthropic-version': '2023-06-01',
      },
    })
    if (res.ok) {
      const data = await res.json()
      return { balance_usd: null, balance_raw: JSON.stringify(data) }
    }
    return { balance_usd: null, balance_raw: null, error: `HTTP ${res.status}` }
  } catch (e: any) {
    return { balance_usd: null, balance_raw: null, error: e.message }
  }
}

// 查询 Gemini（Google AI Studio 没有公开余额 API，只验证 key 有效性）
async function queryGeminiBalance(provider: ApiProvider): Promise<QueryResult> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${provider.api_key}`
    )
    if (res.ok) {
      return { balance_usd: null, balance_raw: 'Key valid (Google AI Studio has no balance API)' }
    }
    return { balance_usd: null, balance_raw: null, error: `HTTP ${res.status}` }
  } catch (e: any) {
    return { balance_usd: null, balance_raw: null, error: e.message }
  }
}

export async function queryBalance(provider: ApiProvider): Promise<QueryResult> {
  switch (provider.provider_type) {
    case 'anthropic':
      return queryAnthropicBalance(provider)
    case 'gemini':
      return queryGeminiBalance(provider)
    case 'openai':
    case 'custom':
    default:
      return queryOpenAIBalance(provider)
  }
}

// 验证 API key 是否有效（发一个最小请求）
export async function validateApiKey(provider: ApiProvider): Promise<boolean> {
  try {
    const baseUrl = provider.provider_type === 'anthropic'
      ? 'https://api.anthropic.com'
      : provider.base_url

    if (provider.provider_type === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/models', {
        headers: {
          'x-api-key': provider.api_key,
          'anthropic-version': '2023-06-01',
        },
      })
      return res.ok || res.status === 404
    }

    const res = await fetch(`${baseUrl}/v1/models`, {
      headers: { Authorization: `Bearer ${provider.api_key}` },
    })
    return res.ok
  } catch {
    return false
  }
}
