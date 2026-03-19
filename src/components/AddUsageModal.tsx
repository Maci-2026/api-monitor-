import { useState } from 'react'
import { addUsageRecord } from '../lib/db'
import { ApiProvider } from '../types'
import { searchModels } from '../lib/models'

interface Props {
  providers: ApiProvider[]
  onAdded: () => void
  onClose: () => void
}

export default function AddUsageModal({ providers, onAdded, onClose }: Props) {
  const [providerId, setProviderId] = useState(providers[0]?.id ?? '')
  const [model, setModel] = useState('')
  const [modelInput, setModelInput] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [promptTokens, setPromptTokens] = useState('')
  const [completionTokens, setCompletionTokens] = useState('')
  const [costUsd, setCostUsd] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const suggestions = searchModels(modelInput)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!providerId || !model) { setError('请选择服务商和模型'); return }
    setLoading(true); setError('')
    try {
      const pt = parseInt(promptTokens) || 0
      const ct = parseInt(completionTokens) || 0
      await addUsageRecord({
        provider_id: providerId, model,
        prompt_tokens: pt, completion_tokens: ct, total_tokens: pt + ct,
        cost_usd: costUsd ? parseFloat(costUsd) : null,
      })
      onAdded()
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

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
        <h2 style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '-0.3px', marginBottom: '20px' }}>
          记录用量
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Provider */}
            <div>
              <label style={labelStyle}>服务商</label>
              <select value={providerId} onChange={e => setProviderId(e.target.value)} style={inputStyle}>
                {providers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            {/* Model search */}
            <div style={{ position: 'relative' }}>
              <label style={labelStyle}>模型</label>
              <input
                value={model || modelInput}
                onChange={e => { setModelInput(e.target.value); setModel(e.target.value); setShowSuggestions(true) }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                placeholder="搜索模型名，如 gpt-4o、deepseek…"
                style={inputStyle}
              />
              {showSuggestions && suggestions.length > 0 && (
                <div style={{
                  position: 'absolute', zIndex: 10, width: '100%', marginTop: '4px',
                  background: 'rgba(18,18,28,0.98)', border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '14px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                  maxHeight: '200px', overflowY: 'auto',
                }}>
                  {suggestions.map(m => (
                    <button key={m} type="button"
                      onMouseDown={() => { setModel(m); setModelInput(''); setShowSuggestions(false) }}
                      style={{
                        display: 'block', width: '100%', textAlign: 'left',
                        padding: '9px 14px', fontSize: '13px', color: '#cbd5e1',
                        background: 'transparent', border: 'none', cursor: 'pointer',
                        transition: 'background 0.1s',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Tokens */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={labelStyle}>输入 Tokens</label>
                <input type="number" value={promptTokens} onChange={e => setPromptTokens(e.target.value)}
                  placeholder="0" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>输出 Tokens</label>
                <input type="number" value={completionTokens} onChange={e => setCompletionTokens(e.target.value)}
                  placeholder="0" style={inputStyle} />
              </div>
            </div>

            <div>
              <label style={labelStyle}>费用 USD（可选）</label>
              <input type="number" step="0.000001" value={costUsd} onChange={e => setCostUsd(e.target.value)}
                placeholder="0.000000" style={inputStyle} />
            </div>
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
            }}>取消</button>
            <button type="submit" disabled={loading} style={{
              flex: 2, padding: '12px', borderRadius: '14px', fontSize: '13px', fontWeight: 600,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              border: 'none', color: '#fff', cursor: 'pointer', opacity: loading ? 0.6 : 1,
            }}>{loading ? '保存中…' : '保存'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  fontSize: '11px', color: '#64748b', fontWeight: 500,
  textTransform: 'uppercase', letterSpacing: '0.06em',
  display: 'block', marginBottom: '6px',
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 14px', borderRadius: '12px', fontSize: '13px',
  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
  color: '#f0f0f5', outline: 'none',
}
