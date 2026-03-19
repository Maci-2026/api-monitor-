import { useState } from 'react'
import { addProvider } from '../lib/db'
import { ApiProvider } from '../types'

interface Props {
  onAdded: (p: ApiProvider) => void
  onClose: () => void
}

const PROVIDER_TYPES = [
  { value: 'openai',    label: 'OpenAI',             color: '#10b981' },
  { value: 'anthropic', label: 'Anthropic (Claude)',  color: '#f97316' },
  { value: 'gemini',    label: 'Google Gemini',       color: '#3b82f6' },
  { value: 'custom',    label: '自定义 / 中转站',     color: '#a855f7' },
]

const DEFAULT_URLS: Record<string, string> = {
  openai: 'https://api.openai.com',
  anthropic: 'https://api.anthropic.com',
  gemini: 'https://generativelanguage.googleapis.com',
  custom: '',
}

export default function AddProviderModal({ onAdded, onClose }: Props) {
  const [name, setName] = useState('')
  const [type, setType] = useState<ApiProvider['provider_type']>('openai')
  const [baseUrl, setBaseUrl] = useState(DEFAULT_URLS.openai)
  const [apiKey, setApiKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleTypeChange = (t: ApiProvider['provider_type']) => {
    setType(t)
    setBaseUrl(DEFAULT_URLS[t] ?? '')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !apiKey.trim()) { setError('名称和 API Key 不能为空'); return }
    setLoading(true); setError('')
    try {
      const p = await addProvider({
        name: name.trim(),
        base_url: baseUrl.trim().replace(/\/$/, ''),
        api_key: apiKey.trim(),
        provider_type: type,
      })
      onAdded(p)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  const selectedType = PROVIDER_TYPES.find(t => t.value === type)!

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 50, padding: '16px', backdropFilter: 'blur(8px)',
    }}>
      <div className="fade-in" style={{
        background: 'rgba(18,18,28,0.95)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '28px', width: '100%', maxWidth: '420px',
        padding: '28px', boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
      }}>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '-0.3px', marginBottom: '4px' }}>
            添加 API 服务商
          </h2>
          <p style={{ fontSize: '13px', color: '#475569' }}>填入你的 API Key，开始监控余额</p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Type selector */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
            {PROVIDER_TYPES.map(t => (
              <button key={t.value} type="button" onClick={() => handleTypeChange(t.value as any)}
                style={{
                  padding: '10px 12px', borderRadius: '14px', fontSize: '12px', fontWeight: 500,
                  border: type === t.value ? `1px solid ${t.color}44` : '1px solid rgba(255,255,255,0.07)',
                  background: type === t.value ? `${t.color}15` : 'rgba(255,255,255,0.03)',
                  color: type === t.value ? t.color : '#64748b',
                  cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Field label="名称" value={name} onChange={setName} placeholder="例如：我的 OpenAI" />
            <Field label="Base URL" value={baseUrl} onChange={setBaseUrl} placeholder="https://api.example.com" />
            <Field label="API Key" value={apiKey} onChange={setApiKey} placeholder="sk-..." type="password" />
          </div>

          {error && (
            <div style={{ fontSize: '12px', color: '#f87171', marginTop: '12px', padding: '10px 12px', background: 'rgba(239,68,68,0.08)', borderRadius: '10px' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button type="button" onClick={onClose} style={{
              flex: 1, padding: '12px', borderRadius: '14px', fontSize: '13px', fontWeight: 500,
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
              color: '#94a3b8', cursor: 'pointer',
            }}>
              取消
            </button>
            <button type="submit" disabled={loading} style={{
              flex: 2, padding: '12px', borderRadius: '14px', fontSize: '13px', fontWeight: 600,
              background: `linear-gradient(135deg, ${selectedType.color}, ${selectedType.color}cc)`,
              border: 'none', color: '#fff', cursor: 'pointer',
              opacity: loading ? 0.6 : 1,
              boxShadow: `0 4px 15px ${selectedType.color}33`,
            }}>
              {loading ? '添加中…' : '添加'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Field({ label, value, onChange, placeholder, type = 'text' }: {
  label: string; value: string; onChange: (v: string) => void; placeholder: string; type?: string
}) {
  return (
    <div>
      <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%', padding: '10px 14px', borderRadius: '12px', fontSize: '13px',
          background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
          color: '#f0f0f5', outline: 'none', transition: 'border-color 0.15s',
        }}
        onFocus={e => (e.target.style.borderColor = 'rgba(99,102,241,0.5)')}
        onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.08)')}
      />
    </div>
  )
}
