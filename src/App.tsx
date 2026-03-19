import { useEffect, useState } from 'react'
import { ApiProvider, BalanceRecord } from './types'
import { getProviders, deleteProvider, getLatestBalance, saveBalance } from './lib/db'
import { queryBalance } from './lib/apiQuery'
import ProviderCard from './components/ProviderCard'
import AddProviderModal from './components/AddProviderModal'
import AddUsageModal from './components/AddUsageModal'

export default function App() {
  const [providers, setProviders] = useState<ApiProvider[]>([])
  const [balances, setBalances] = useState<Record<string, BalanceRecord | null>>({})
  const [showAdd, setShowAdd] = useState(false)
  const [showUsage, setShowUsage] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshingAll, setRefreshingAll] = useState(false)

  const loadProviders = async () => {
    const ps = await getProviders()
    setProviders(ps)
    const bals: Record<string, BalanceRecord | null> = {}
    await Promise.all(ps.map(async p => { bals[p.id] = await getLatestBalance(p.id) }))
    setBalances(bals)
    setLoading(false)
  }

  useEffect(() => { loadProviders() }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('确认删除？')) return
    await deleteProvider(id)
    setProviders(ps => ps.filter(p => p.id !== id))
    setBalances(prev => { const n = { ...prev }; delete n[id]; return n })
  }

  const handleRefreshBalance = async (providerId: string) => {
    const p = providers.find(x => x.id === providerId)
    if (!p) return
    const result = await queryBalance(p)
    await saveBalance(p.id, result.balance_usd, result.balance_raw)
    const bal = await getLatestBalance(p.id)
    setBalances(prev => ({ ...prev, [p.id]: bal }))
  }

  const handleRefreshAll = async () => {
    setRefreshingAll(true)
    await Promise.all(providers.map(p => handleRefreshBalance(p.id)))
    setRefreshingAll(false)
  }

  const validBalances = Object.values(balances).filter(b => b?.balance_usd != null)
  const totalBalance = validBalances.reduce((s, b) => s + (b!.balance_usd ?? 0), 0)

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #0a0a0f 0%, #0d0d1a 50%, #0a0f0a 100%)' }}>
      {/* Ambient background blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div style={{
          position: 'absolute', top: '-20%', left: '-10%', width: '50vw', height: '50vw',
          background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)',
          borderRadius: '50%',
        }} />
        <div style={{
          position: 'absolute', bottom: '-10%', right: '-10%', width: '40vw', height: '40vw',
          background: 'radial-gradient(circle, rgba(16,185,129,0.05) 0%, transparent 70%)',
          borderRadius: '50%',
        }} />
      </div>

      <div className="relative max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-emerald-400 pulse-dot" />
              <span className="text-xs text-slate-500 font-medium tracking-widest uppercase">Live</span>
            </div>
            <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.5px', lineHeight: 1.1 }}>
              API Monitor
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {providers.length > 0 && (
              <button onClick={handleRefreshAll} disabled={refreshingAll}
                style={{
                  padding: '8px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 500,
                  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)',
                  color: '#94a3b8', cursor: 'pointer', transition: 'all 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
              >
                {refreshingAll ? '刷新中…' : '全部刷新'}
              </button>
            )}
            {providers.length > 0 && (
              <button onClick={() => setShowUsage(true)}
                style={{
                  padding: '8px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 500,
                  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)',
                  color: '#94a3b8', cursor: 'pointer', transition: 'all 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
              >
                记录用量
              </button>
            )}
            <button onClick={() => setShowAdd(true)}
              style={{
                padding: '8px 20px', borderRadius: '20px', fontSize: '13px', fontWeight: 600,
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                border: 'none', color: '#fff', cursor: 'pointer', transition: 'all 0.2s',
                boxShadow: '0 4px 15px rgba(99,102,241,0.3)',
              }}
              onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-1px)')}
              onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              + 添加
            </button>
          </div>
        </div>

        {/* Summary widgets */}
        {providers.length > 0 && (
          <div className="grid grid-cols-3 gap-3 mb-6">
            <SummaryWidget
              label="服务商"
              value={String(providers.length)}
              sub="个账户"
              color="#6366f1"
            />
            <SummaryWidget
              label="总余额"
              value={validBalances.length > 0 ? `$${totalBalance.toFixed(2)}` : '—'}
              sub="USD"
              color="#10b981"
            />
            <SummaryWidget
              label="已查询"
              value={String(validBalances.length)}
              sub={`/ ${providers.length} 个`}
              color="#f59e0b"
            />
          </div>
        )}

        {/* Provider grid */}
        {loading ? (
          <div style={{ textAlign: 'center', color: '#475569', paddingTop: '80px', fontSize: '14px' }}>
            加载中…
          </div>
        ) : providers.length === 0 ? (
          <EmptyState onAdd={() => setShowAdd(true)} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {providers.map((p, i) => (
              <div key={p.id} className="fade-in" style={{ animationDelay: `${i * 60}ms` }}>
                <ProviderCard
                  provider={p}
                  latestBalance={balances[p.id] ?? null}
                  onDelete={handleDelete}
                  onRefresh={() => handleRefreshBalance(p.id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {showAdd && (
        <AddProviderModal
          onAdded={p => {
            setProviders(prev => [...prev, p])
            setBalances(prev => ({ ...prev, [p.id]: null }))
            setShowAdd(false)
          }}
          onClose={() => setShowAdd(false)}
        />
      )}
      {showUsage && (
        <AddUsageModal
          providers={providers}
          onAdded={() => setShowUsage(false)}
          onClose={() => setShowUsage(false)}
        />
      )}
    </div>
  )
}

function SummaryWidget({ label, value, sub, color }: {
  label: string; value: string; sub: string; color: string
}) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.03)',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: '20px',
      padding: '20px',
      backdropFilter: 'blur(20px)',
    }}>
      <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
        {label}
      </div>
      <div style={{ fontSize: '28px', fontWeight: 700, color, letterSpacing: '-0.5px', lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>{sub}</div>
    </div>
  )
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div style={{ textAlign: 'center', paddingTop: '80px', paddingBottom: '80px' }}>
      <div style={{
        width: '72px', height: '72px', borderRadius: '24px', margin: '0 auto 20px',
        background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px',
      }}>
        🔑
      </div>
      <div style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>还没有 API</div>
      <div style={{ fontSize: '14px', color: '#475569', marginBottom: '28px' }}>
        添加你的第一个 API Key，开始监控余额
      </div>
      <button onClick={onAdd} style={{
        padding: '12px 28px', borderRadius: '24px', fontSize: '14px', fontWeight: 600,
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        border: 'none', color: '#fff', cursor: 'pointer',
        boxShadow: '0 4px 20px rgba(99,102,241,0.35)',
      }}>
        添加第一个 API
      </button>
    </div>
  )
}
