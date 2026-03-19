import { useEffect, useState } from 'react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Tooltip, Filler,
} from 'chart.js'
import { ApiProvider, BalanceRecord } from '../types'
import { getBalanceHistory, getTotalUsage } from '../lib/db'
import { queryBalance } from '../lib/apiQuery'
import { saveBalance } from '../lib/db'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

interface Props {
  provider: ApiProvider
  latestBalance: BalanceRecord | null
  onDelete: (id: string) => void
  onRefresh: () => void
}

const TYPE_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  openai:    { label: 'OpenAI',    color: '#10b981', bg: 'rgba(16,185,129,0.12)',  dot: '#10b981' },
  anthropic: { label: 'Anthropic', color: '#f97316', bg: 'rgba(249,115,22,0.12)',  dot: '#f97316' },
  gemini:    { label: 'Gemini',    color: '#3b82f6', bg: 'rgba(59,130,246,0.12)',  dot: '#3b82f6' },
  custom:    { label: '自定义',    color: '#a855f7', bg: 'rgba(168,85,247,0.12)',  dot: '#a855f7' },
}

export default function ProviderCard({ provider, latestBalance, onDelete, onRefresh }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [history, setHistory] = useState<BalanceRecord[]>([])
  const [usage, setUsage] = useState({ total_tokens: 0, total_cost: 0 })
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const cfg = TYPE_CONFIG[provider.provider_type] ?? TYPE_CONFIG.custom

  useEffect(() => {
    if (expanded) {
      getBalanceHistory(provider.id).then(setHistory)
      getTotalUsage(provider.id).then(setUsage)
    }
  }, [expanded, provider.id])

  const handleRefresh = async () => {
    setRefreshing(true)
    setError('')
    try {
      const result = await queryBalance(provider)
      if (result.error && !result.balance_raw) {
        setError(result.error)
      } else {
        await saveBalance(provider.id, result.balance_usd, result.balance_raw)
        onRefresh()
        if (expanded) {
          const h = await getBalanceHistory(provider.id)
          setHistory(h)
        }
      }
    } catch (e: any) {
      setError(e.message)
    } finally {
      setRefreshing(false)
    }
  }

  const hasChartData = history.length > 1 && history.some(h => h.balance_usd != null)

  const chartData = {
    labels: history.map(h => {
      const d = new Date(h.checked_at)
      return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
    }),
    datasets: [{
      data: history.map(h => h.balance_usd),
      borderColor: cfg.color,
      backgroundColor: cfg.bg,
      fill: true,
      tension: 0.4,
      pointRadius: 0,
      pointHoverRadius: 4,
      borderWidth: 2,
    }],
  }

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false }, tooltip: {
      backgroundColor: 'rgba(15,15,25,0.9)',
      borderColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
      titleColor: '#94a3b8',
      bodyColor: '#f0f0f5',
      padding: 10,
    }},
    scales: {
      x: { display: false },
      y: {
        ticks: { color: '#475569', font: { size: 10 } },
        grid: { color: 'rgba(255,255,255,0.04)' },
        border: { display: false },
      },
    },
  }

  return (
    <div style={{
      background: 'rgba(255,255,255,0.03)',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: '24px',
      overflow: 'hidden',
      backdropFilter: 'blur(20px)',
      transition: 'border-color 0.2s, transform 0.2s',
    }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.13)'
        e.currentTarget.style.transform = 'translateY(-2px)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'
        e.currentTarget.style.transform = 'translateY(0)'
      }}
    >
      {/* Card top accent line */}
      <div style={{ height: '2px', background: `linear-gradient(90deg, ${cfg.color}, transparent)` }} />

      <div style={{ padding: '20px' }}>
        {/* Type badge + name */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '5px',
              fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
              background: cfg.bg, color: cfg.color, marginBottom: '6px',
            }}>
              <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: cfg.dot }} />
              {cfg.label}
            </span>
            <div style={{ fontSize: '15px', fontWeight: 600, letterSpacing: '-0.2px' }}>
              {provider.name}
            </div>
            <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {provider.base_url.replace('https://', '')}
            </div>
          </div>

          {/* Balance */}
          <div style={{ textAlign: 'right' }}>
            {latestBalance?.balance_usd != null ? (
              <>
                <div style={{ fontSize: '22px', fontWeight: 700, color: '#10b981', letterSpacing: '-0.5px', lineHeight: 1 }}>
                  ${latestBalance.balance_usd.toFixed(2)}
                </div>
                <div style={{ fontSize: '10px', color: '#475569', marginTop: '3px' }}>
                  {new Date(latestBalance.checked_at).toLocaleString('zh-CN', {
                    month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'
                  })}
                </div>
              </>
            ) : (
              <div style={{ fontSize: '13px', color: '#334155' }}>未查询</div>
            )}
          </div>
        </div>

        {/* Mini sparkline (always visible if data exists) */}
        {latestBalance && (
          <MiniSparkline providerId={provider.id} color={cfg.color} bg={cfg.bg} />
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
          <button onClick={handleRefresh} disabled={refreshing}
            style={{
              flex: 1, padding: '8px', borderRadius: '12px', fontSize: '12px', fontWeight: 500,
              background: cfg.bg, border: `1px solid ${cfg.color}22`,
              color: cfg.color, cursor: 'pointer', transition: 'all 0.15s',
              opacity: refreshing ? 0.5 : 1,
            }}
          >
            {refreshing ? '查询中…' : '刷新余额'}
          </button>
          <button onClick={() => setExpanded(v => !v)}
            style={{
              flex: 1, padding: '8px', borderRadius: '12px', fontSize: '12px', fontWeight: 500,
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
              color: '#94a3b8', cursor: 'pointer', transition: 'all 0.15s',
            }}
          >
            {expanded ? '收起' : '详情'}
          </button>
          <button onClick={() => onDelete(provider.id)}
            style={{
              padding: '8px 12px', borderRadius: '12px', fontSize: '12px',
              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)',
              color: '#ef4444', cursor: 'pointer', transition: 'all 0.15s',
            }}
          >
            ✕
          </button>
        </div>

        {error && (
          <div style={{ fontSize: '11px', color: '#f87171', marginTop: '8px', padding: '8px 10px', background: 'rgba(239,68,68,0.08)', borderRadius: '8px' }}>
            {error}
          </div>
        )}
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
            <StatBlock label="累计 Tokens" value={usage.total_tokens.toLocaleString()} />
            <StatBlock label="累计费用" value={`$${usage.total_cost.toFixed(4)}`} accent="#f59e0b" />
          </div>

          {hasChartData ? (
            <div>
              <div style={{ fontSize: '11px', color: '#475569', marginBottom: '8px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                余额趋势
              </div>
              <Line data={chartData} options={chartOptions as any} />
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: '#334155', fontSize: '12px', padding: '16px 0' }}>
              多次刷新后显示趋势图
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function StatBlock({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.03)', borderRadius: '14px',
      padding: '12px 14px', border: '1px solid rgba(255,255,255,0.05)',
    }}>
      <div style={{ fontSize: '10px', color: '#475569', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
        {label}
      </div>
      <div style={{ fontSize: '18px', fontWeight: 700, color: accent ?? '#f0f0f5', letterSpacing: '-0.3px' }}>
        {value}
      </div>
    </div>
  )
}

function MiniSparkline({ providerId, color, bg }: { providerId: string; color: string; bg: string }) {
  const [data, setData] = useState<number[]>([])

  useEffect(() => {
    getBalanceHistory(providerId, 3).then(h => {
      const vals = h.map(r => r.balance_usd).filter(v => v != null) as number[]
      setData(vals)
    })
  }, [providerId])

  if (data.length < 2) return null

  const chartData = {
    labels: data.map((_, i) => String(i)),
    datasets: [{
      data,
      borderColor: color,
      backgroundColor: bg,
      fill: true,
      tension: 0.4,
      pointRadius: 0,
      borderWidth: 1.5,
    }],
  }

  return (
    <div style={{ height: '36px', marginTop: '4px' }}>
      <Line data={chartData} options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: { x: { display: false }, y: { display: false } },
        animation: false,
      } as any} />
    </div>
  )
}
