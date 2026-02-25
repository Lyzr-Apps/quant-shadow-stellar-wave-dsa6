'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  listSchedules,
  pauseSchedule,
  resumeSchedule,
  getScheduleLogs,
  cronToHuman,
  triggerScheduleNow,
  type Schedule,
  type ExecutionLog,
} from '@/lib/scheduler'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
// Tabs available if needed
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  HiTrendingUp,
  HiTrendingDown,
} from 'react-icons/hi'
import {
  HiOutlineChartBar,
  HiOutlineClock,
  HiOutlineCog,
  HiOutlineEye,
  HiOutlineRefresh,
  HiOutlineFilter,
  HiOutlinePlus,
  HiOutlineArrowLeft,
  HiOutlineLightningBolt,
  HiOutlineShieldCheck,
  HiOutlineExclamation,
  HiOutlineBell,
  HiOutlineTrash,
  HiOutlinePlay,
  HiOutlineChevronRight,
  HiOutlineX,
  HiOutlineClipboardList,
  HiOutlineCheckCircle,
  HiOutlineXCircle,
  HiOutlineInformationCircle,
  HiOutlineArrowUp,
  HiOutlineArrowDown,
} from 'react-icons/hi'
import { Loader2 } from 'lucide-react'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MANAGER_AGENT_ID = '699f0c4e32f194e3b7d6d20d'
const INITIAL_SCHEDULE_ID = '699f0c56399dfadeac398623'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Signal {
  signal_id?: string
  instrument?: string
  direction?: string
  signal_type?: string
  entry_price?: number
  stop_loss?: number
  target_1?: number
  target_2?: number
  risk_reward_ratio?: string
  confidence?: number
  manipulation_type?: string
  dimensions_confirmed?: number
  cash_evidence?: string
  futures_evidence?: string
  options_evidence?: string
  institutional_reasoning?: string
  urgency?: string
  time_horizon?: string
  scan_timestamp?: string
  outcome?: string
  actual_return?: number
}

interface SectorActivity {
  sector?: string
  institutional_activity?: string
  direction?: string
}

interface MarketOverview {
  nifty_trend?: string
  bank_nifty_trend?: string
  overall_institutional_bias?: string
  sector_activity?: SectorActivity[]
  key_levels_nifty?: string
  key_levels_banknifty?: string
  vix_status?: string
}

interface AlertItem {
  alert_type?: string
  message?: string
  severity?: string
}

interface ScanResult {
  scan_id?: string
  scan_timestamp?: string
  market_status?: string
  signals?: Signal[]
  market_overview?: MarketOverview
  alerts?: AlertItem[]
  scan_summary?: string
  total_signals?: number
  high_confidence_count?: number
}

interface WatchlistItem {
  instrument: string
  added: string
  lastSignalDirection?: string
  lastSignalType?: string
  notes?: string
}

type ScreenType = 'scanner' | 'signal-detail' | 'history' | 'watchlist' | 'settings'

// ---------------------------------------------------------------------------
// Sample data
// ---------------------------------------------------------------------------

const SAMPLE_SCAN: ScanResult = {
  scan_id: 'SCAN-2026-0225-1045',
  scan_timestamp: '2026-02-25T10:45:00+05:30',
  market_status: 'open',
  signals: [
    {
      signal_id: 'SIG-001',
      instrument: 'RELIANCE',
      direction: 'BUY',
      signal_type: 'Equity',
      entry_price: 2845.50,
      stop_loss: 2810.00,
      target_1: 2895.00,
      target_2: 2940.00,
      risk_reward_ratio: '1:1.4',
      confidence: 87,
      manipulation_type: 'fake_volume',
      dimensions_confirmed: 3,
      cash_evidence: 'Significant block deal activity detected at 2840-2850 range. Volume spike 3.2x above 20-day average with concentrated buying from DII counters.',
      futures_evidence: 'Long buildup confirmed with OI increase of 12.4% alongside 1.8% price increase. Basis at premium of 18 points vs normal 8-10 points.',
      options_evidence: '2900 CE seeing heavy OI buildup (8.2L contracts). Put writing concentrated at 2800 PE. IV skew favoring calls by 2.1 points.',
      institutional_reasoning: 'Three-dimensional confirmation: Cash market shows institutional accumulation via block deals, futures show aggressive long buildup with premium basis, and options chain confirms bullish positioning with call buying and put writing. Pattern consistent with pre-announcement institutional positioning.',
      urgency: 'Immediate',
      time_horizon: 'Intraday',
    },
    {
      signal_id: 'SIG-002',
      instrument: 'BANKNIFTY',
      direction: 'SELL',
      signal_type: 'F&O',
      entry_price: 48250.00,
      stop_loss: 48500.00,
      target_1: 47900.00,
      target_2: 47650.00,
      risk_reward_ratio: '1:1.4',
      confidence: 79,
      manipulation_type: 'oi_buildup',
      dimensions_confirmed: 2,
      cash_evidence: 'Banking heavyweights HDFC Bank, ICICI Bank showing selling pressure. Sectoral breadth negative with 8/12 banking stocks declining.',
      futures_evidence: 'Short buildup in BANKNIFTY futures with OI increase of 8.6% alongside 0.9% price decline. Basis narrowing rapidly from +35 to +12.',
      options_evidence: '48000 PE seeing aggressive buying. Call writers dominating at 48500-49000 strikes. PCR dropping below 0.85.',
      institutional_reasoning: 'Futures and options confirm bearish institutional positioning. Cash market breadth supports the thesis. Basis collapse indicates smart money unwinding longs.',
      urgency: 'High',
      time_horizon: 'Short-term',
    },
    {
      signal_id: 'SIG-003',
      instrument: 'TATASTEEL',
      direction: 'BUY',
      signal_type: 'Metal',
      entry_price: 148.20,
      stop_loss: 144.50,
      target_1: 153.00,
      target_2: 158.00,
      risk_reward_ratio: '1:1.3',
      confidence: 72,
      manipulation_type: 'basis_anomaly',
      dimensions_confirmed: 2,
      cash_evidence: 'Bulk deal of 45L shares at 147.80 by foreign institutional investor. Volume 2.8x average.',
      futures_evidence: 'Futures premium widening from 0.5 to 1.8 points. OI increase 6.2% with price uptick.',
      options_evidence: '150 CE seeing moderate buying interest. Put OI declining at 145 strike.',
      institutional_reasoning: 'FII accumulation via bulk deals with futures premium expansion suggests institutional bullish positioning in metals ahead of global commodity cycle upturn.',
      urgency: 'Medium',
      time_horizon: 'Medium-term',
    },
    {
      signal_id: 'SIG-004',
      instrument: 'NIFTY',
      direction: 'BUY',
      signal_type: 'F&O',
      entry_price: 22480.00,
      stop_loss: 22350.00,
      target_1: 22620.00,
      target_2: 22750.00,
      risk_reward_ratio: '1:1.1',
      confidence: 65,
      manipulation_type: 'retail_trap',
      dimensions_confirmed: 2,
      cash_evidence: 'Advance-decline ratio improving. FII net buying in cash segment Rs 1,245 Cr today.',
      futures_evidence: 'NIFTY futures OI steady with slight long addition. Basis stable at +22 points.',
      options_evidence: 'Max pain shifting to 22500. Put writing strong at 22400-22300 range.',
      institutional_reasoning: 'Retail traders trapped short below 22500 while institutional flow remains net positive. Options positioning suggests floor at 22400 with potential short-covering rally.',
      urgency: 'Medium',
      time_horizon: 'Intraday',
    },
  ],
  market_overview: {
    nifty_trend: 'Cautiously bullish. Index holding above 22,400 support with FII buying providing floor. Resistance at 22,650.',
    bank_nifty_trend: 'Bearish. Private banking stocks under pressure. Immediate support at 47,800. Overhead resistance 48,600.',
    overall_institutional_bias: 'Bullish',
    sector_activity: [
      { sector: 'Banking', institutional_activity: 'Net selling by FIIs, selective DII buying in PSU banks', direction: 'Bearish' },
      { sector: 'IT', institutional_activity: 'Sector rotation out of IT into metals/infra', direction: 'Neutral' },
      { sector: 'Metals', institutional_activity: 'Aggressive FII accumulation via block deals and futures', direction: 'Bullish' },
      { sector: 'Auto', institutional_activity: 'Mixed. DII adding, FII reducing exposure', direction: 'Neutral' },
      { sector: 'Energy', institutional_activity: 'Strong DII buying in Reliance, ONGC', direction: 'Bullish' },
    ],
    key_levels_nifty: 'Support: 22,350 / 22,200 | Resistance: 22,650 / 22,800',
    key_levels_banknifty: 'Support: 47,800 / 47,500 | Resistance: 48,500 / 48,900',
    vix_status: 'India VIX at 13.45, below 20-day average of 14.2. Low volatility regime favoring directional trades.',
  },
  alerts: [
    { alert_type: 'high_confidence_signal', message: 'RELIANCE showing 87% confidence BUY signal with 3-dimension confirmation. Immediate action recommended.', severity: 'Critical' },
    { alert_type: 'manipulation_detected', message: 'Unusual put writing detected in BANKNIFTY 48000 PE. Potential institutional short setup.', severity: 'High' },
    { alert_type: 'unusual_activity', message: 'Metals sector seeing coordinated FII buying across TATASTEEL, HINDALCO, JSW Steel futures.', severity: 'Medium' },
  ],
  scan_summary: 'Market scan identifies 4 actionable signals across equity, F&O, and metals segments. Institutional bias remains bullish overall with selective bearish positioning in banking. RELIANCE stands out as highest-confidence opportunity with 3-dimensional cross-verification confirming institutional accumulation. BANKNIFTY short setup detected via futures/options divergence. Metals sector showing coordinated FII interest worth monitoring. Risk environment favorable with VIX below average.',
  total_signals: 4,
  high_confidence_count: 2,
}

const SAMPLE_WATCHLIST: WatchlistItem[] = [
  { instrument: 'RELIANCE', added: '2026-02-24T09:15:00+05:30', lastSignalDirection: 'BUY', lastSignalType: 'Equity', notes: 'DII accumulation zone' },
  { instrument: 'BANKNIFTY', added: '2026-02-23T10:00:00+05:30', lastSignalDirection: 'SELL', lastSignalType: 'F&O', notes: 'Watch for breakdown below 47800' },
  { instrument: 'TATASTEEL', added: '2026-02-25T10:45:00+05:30', lastSignalDirection: 'BUY', lastSignalType: 'Metal', notes: 'FII block deal activity' },
  { instrument: 'HDFCBANK', added: '2026-02-22T14:30:00+05:30', lastSignalDirection: 'SELL', lastSignalType: 'Equity', notes: 'Institutional selling pressure' },
]

// ---------------------------------------------------------------------------
// Markdown renderer
// ---------------------------------------------------------------------------

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-foreground">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Helper functions
// ---------------------------------------------------------------------------

function formatPrice(price?: number): string {
  if (price === undefined || price === null) return '--'
  return price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatTimestamp(ts?: string): string {
  if (!ts) return '--'
  try {
    const d = new Date(ts)
    return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return ts
  }
}

function formatTime(ts?: string): string {
  if (!ts) return '--'
  try {
    const d = new Date(ts)
    return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ts
  }
}

function getConfidenceColor(c?: number): string {
  if (!c) return 'bg-muted'
  if (c >= 75) return 'bg-emerald-500'
  if (c >= 50) return 'bg-yellow-500'
  return 'bg-red-500'
}

function getConfidenceTextColor(c?: number): string {
  if (!c) return 'text-muted-foreground'
  if (c >= 75) return 'text-emerald-400'
  if (c >= 50) return 'text-yellow-400'
  return 'text-red-400'
}

function getSeverityColor(s?: string): string {
  if (s === 'Critical') return 'border-red-500 bg-red-500/10 text-red-400'
  if (s === 'High') return 'border-orange-500 bg-orange-500/10 text-orange-400'
  return 'border-yellow-500 bg-yellow-500/10 text-yellow-400'
}

function getUrgencyClass(u?: string): string {
  if (u === 'Immediate') return 'border-l-4 border-l-red-500'
  if (u === 'High') return 'border-l-4 border-l-orange-500'
  if (u === 'Medium') return 'border-l-4 border-l-yellow-500'
  return 'border-l-4 border-l-muted'
}

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-sm text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function SidebarNav({ active, onChange }: { active: ScreenType; onChange: (s: ScreenType) => void }) {
  const items: { key: ScreenType; label: string; icon: React.ReactNode }[] = [
    { key: 'scanner', label: 'Scanner', icon: <HiOutlineChartBar className="w-5 h-5" /> },
    { key: 'history', label: 'History', icon: <HiOutlineClipboardList className="w-5 h-5" /> },
    { key: 'watchlist', label: 'Watchlist', icon: <HiOutlineEye className="w-5 h-5" /> },
    { key: 'settings', label: 'Settings', icon: <HiOutlineCog className="w-5 h-5" /> },
  ]
  return (
    <div className="w-14 lg:w-48 flex-shrink-0 bg-card border-r border-border flex flex-col h-screen sticky top-0">
      <div className="p-3 lg:px-4 lg:py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <HiOutlineShieldCheck className="w-6 h-6 text-primary flex-shrink-0" />
          <span className="hidden lg:block text-sm font-semibold tracking-tight text-foreground">InstitutionEdge</span>
        </div>
      </div>
      <nav className="flex-1 py-2">
        {items.map((item) => (
          <button
            key={item.key}
            onClick={() => onChange(item.key)}
            className={cn(
              'w-full flex items-center gap-3 px-3 lg:px-4 py-2.5 text-sm transition-colors',
              active === item.key
                ? 'bg-primary/10 text-primary border-r-2 border-primary'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
            )}
          >
            {item.icon}
            <span className="hidden lg:block">{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="p-3 lg:p-4 border-t border-border">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <HiOutlineInformationCircle className="w-4 h-4 flex-shrink-0" />
          <span className="hidden lg:block">v1.0 | IST</span>
        </div>
      </div>
    </div>
  )
}

function MarketStatusBadge({ status }: { status?: string }) {
  const s = (status ?? '').toLowerCase()
  if (s === 'open') return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">LIVE</Badge>
  if (s === 'pre-open') return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-xs">PRE-OPEN</Badge>
  return <Badge className="bg-muted text-muted-foreground border-border text-xs">CLOSED</Badge>
}

function DirectionBadge({ direction }: { direction?: string }) {
  const d = (direction ?? '').toUpperCase()
  if (d === 'BUY') return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 font-semibold text-xs">BUY</Badge>
  if (d === 'SELL') return <Badge className="bg-red-500/20 text-red-400 border-red-500/30 font-semibold text-xs">SELL</Badge>
  return <Badge variant="outline" className="text-xs">{direction ?? '--'}</Badge>
}

function SignalTypeBadge({ type }: { type?: string }) {
  const t = (type ?? '').toLowerCase()
  let cls = 'bg-primary/20 text-primary border-primary/30'
  if (t.includes('commodity') || t.includes('metal')) cls = 'bg-amber-500/20 text-amber-400 border-amber-500/30'
  if (t.includes('equity')) cls = 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
  return <Badge className={cn(cls, 'text-[10px] leading-tight')}>{type ?? '--'}</Badge>
}

function ConfidenceBar({ value }: { value?: number }) {
  const v = value ?? 0
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', getConfidenceColor(v))} style={{ width: `${v}%` }} />
      </div>
      <span className={cn('text-xs font-mono font-semibold', getConfidenceTextColor(v))}>{v}%</span>
    </div>
  )
}

function AlertCard({ alert }: { alert: AlertItem }) {
  return (
    <div className={cn('border rounded-sm p-2 text-xs', getSeverityColor(alert?.severity))}>
      <div className="flex items-center gap-1.5 mb-1">
        {alert?.severity === 'Critical' ? <HiOutlineExclamation className="w-3.5 h-3.5" /> : <HiOutlineBell className="w-3.5 h-3.5" />}
        <span className="font-semibold uppercase tracking-wide">{alert?.severity ?? 'Info'}</span>
        <span className="text-muted-foreground ml-auto">{(alert?.alert_type ?? '').replace(/_/g, ' ')}</span>
      </div>
      <p>{alert?.message ?? ''}</p>
    </div>
  )
}

function SignalCard({
  signal,
  onClick,
  onAddWatchlist,
  compact,
}: {
  signal: Signal
  onClick: () => void
  onAddWatchlist: (instrument: string) => void
  compact?: boolean
}) {
  return (
    <Card
      className={cn(
        'cursor-pointer transition-colors hover:bg-secondary/30 border-border',
        getUrgencyClass(signal?.urgency)
      )}
      onClick={onClick}
    >
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-foreground">{signal?.instrument ?? '--'}</span>
            <DirectionBadge direction={signal?.direction} />
            <SignalTypeBadge type={signal?.signal_type} />
          </div>
          <div className="flex items-center gap-1">
            {signal?.urgency === 'Immediate' && <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px]">URGENT</Badge>}
            <button
              onClick={(e) => {
                e.stopPropagation()
                onAddWatchlist(signal?.instrument ?? '')
              }}
              className="p-1 rounded-sm hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title="Add to watchlist"
            >
              <HiOutlinePlus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <ConfidenceBar value={signal?.confidence} />
        <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
          <div>
            <span className="text-muted-foreground">Entry</span>
            <div className="font-mono font-medium text-foreground">{formatPrice(signal?.entry_price)}</div>
          </div>
          <div>
            <span className="text-muted-foreground">SL</span>
            <div className="font-mono font-medium text-red-400">{formatPrice(signal?.stop_loss)}</div>
          </div>
          <div>
            <span className="text-muted-foreground">T1</span>
            <div className="font-mono font-medium text-emerald-400">{formatPrice(signal?.target_1)}</div>
          </div>
        </div>
        {!compact && (
          <div className="mt-2 text-xs text-muted-foreground line-clamp-2">
            {signal?.institutional_reasoning ?? ''}
          </div>
        )}
        <div className="flex items-center justify-between mt-2 text-[10px] text-muted-foreground">
          <span>{signal?.time_horizon ?? ''}</span>
          <span>{signal?.dimensions_confirmed ?? 0}D confirmed</span>
          <span className="flex items-center gap-0.5">
            <HiOutlineChevronRight className="w-3 h-3" />
            Details
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

function ScannerScreen({
  scanResult,
  isScanning,
  onScan,
  onSignalClick,
  onAddWatchlist,
  filters,
  setFilters,
  sampleMode,
}: {
  scanResult: ScanResult | null
  isScanning: boolean
  onScan: () => void
  onSignalClick: (s: Signal) => void
  onAddWatchlist: (instrument: string) => void
  filters: { segment: string; confidence: number; direction: string }
  setFilters: React.Dispatch<React.SetStateAction<{ segment: string; confidence: number; direction: string }>>
  sampleMode: boolean
}) {
  const data = sampleMode && !scanResult ? SAMPLE_SCAN : scanResult
  const signals = Array.isArray(data?.signals) ? data.signals : []
  const filtered = signals.filter((s) => {
    if (filters.segment !== 'all' && (s?.signal_type ?? '').toLowerCase() !== filters.segment) return false
    if ((s?.confidence ?? 0) < filters.confidence) return false
    if (filters.direction !== 'all' && (s?.direction ?? '').toUpperCase() !== filters.direction.toUpperCase()) return false
    return true
  })
  const alerts = Array.isArray(data?.alerts) ? data.alerts : []
  const overview = data?.market_overview
  const sectors = Array.isArray(overview?.sector_activity) ? overview.sector_activity : []

  return (
    <div className="flex flex-col h-full">
      {/* Ticker strip */}
      <div className="border-b border-border bg-card px-4 py-2 flex items-center gap-6 overflow-x-auto text-xs flex-shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">NIFTY</span>
          <span className="font-mono font-semibold text-foreground">22,480</span>
          <span className="text-emerald-400 flex items-center gap-0.5"><HiOutlineArrowUp className="w-3 h-3" />+0.42%</span>
        </div>
        <Separator orientation="vertical" className="h-4" />
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">BANKNIFTY</span>
          <span className="font-mono font-semibold text-foreground">48,250</span>
          <span className="text-red-400 flex items-center gap-0.5"><HiOutlineArrowDown className="w-3 h-3" />-0.31%</span>
        </div>
        <Separator orientation="vertical" className="h-4" />
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">VIX</span>
          <span className="font-mono font-semibold text-foreground">13.45</span>
          <span className="text-emerald-400">Low</span>
        </div>
        <Separator orientation="vertical" className="h-4" />
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">GOLD</span>
          <span className="font-mono font-semibold text-foreground">62,840</span>
          <span className="text-emerald-400 flex items-center gap-0.5"><HiOutlineArrowUp className="w-3 h-3" />+0.18%</span>
        </div>
        <Separator orientation="vertical" className="h-4" />
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">CRUDE</span>
          <span className="font-mono font-semibold text-foreground">6,125</span>
          <span className="text-red-400 flex items-center gap-0.5"><HiOutlineArrowDown className="w-3 h-3" />-0.65%</span>
        </div>
      </div>

      {/* Alerts strip */}
      {alerts.length > 0 && (
        <div className="border-b border-border bg-card/50 px-4 py-2 flex gap-2 overflow-x-auto flex-shrink-0">
          {alerts.map((a, i) => (
            <AlertCard key={i} alert={a} />
          ))}
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Signals */}
        <div className="flex-1 lg:w-[65%] flex flex-col border-r border-border">
          {/* Controls */}
          <div className="px-4 py-2 border-b border-border flex items-center gap-2 flex-wrap flex-shrink-0">
            <Button onClick={onScan} disabled={isScanning} size="sm" className="gap-1.5">
              {isScanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <HiOutlineLightningBolt className="w-3.5 h-3.5" />}
              {isScanning ? 'Scanning...' : 'Scan Now'}
            </Button>
            <Separator orientation="vertical" className="h-5" />
            <div className="flex items-center gap-1.5">
              <HiOutlineFilter className="w-3.5 h-3.5 text-muted-foreground" />
              <Select value={filters.segment} onValueChange={(v) => setFilters((p) => ({ ...p, segment: v }))}>
                <SelectTrigger className="h-7 w-24 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="equity">Equity</SelectItem>
                  <SelectItem value="f&o">F&O</SelectItem>
                  <SelectItem value="commodity">Commodity</SelectItem>
                  <SelectItem value="metal">Metal</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filters.direction} onValueChange={(v) => setFilters((p) => ({ ...p, direction: v }))}>
                <SelectTrigger className="h-7 w-20 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="BUY">Buy</SelectItem>
                  <SelectItem value="SELL">Sell</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-1.5 ml-auto text-xs text-muted-foreground">
              <HiOutlineClock className="w-3.5 h-3.5" />
              {data?.scan_timestamp ? formatTime(data.scan_timestamp) : 'No scan yet'}
            </div>
          </div>

          {/* Signal list */}
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-2">
              {isScanning && (
                <Card className="border-border">
                  <CardContent className="p-6 flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">Analyzing 3 market dimensions...</p>
                    <p className="text-xs text-muted-foreground">Cash / Futures / Options cross-verification in progress</p>
                  </CardContent>
                </Card>
              )}
              {!isScanning && !data && (
                <Card className="border-border">
                  <CardContent className="p-8 flex flex-col items-center gap-3">
                    <HiOutlineChartBar className="w-10 h-10 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">Ready to scan</p>
                    <p className="text-xs text-muted-foreground text-center max-w-xs">
                      Click "Scan Now" to analyze equity, F&O, and commodity markets for institutional manipulation patterns and actionable signals.
                    </p>
                  </CardContent>
                </Card>
              )}
              {!isScanning && data && filtered.length === 0 && (
                <Card className="border-border">
                  <CardContent className="p-6 flex flex-col items-center gap-2">
                    <HiOutlineShieldCheck className="w-8 h-8 text-emerald-400" />
                    <p className="text-sm font-medium text-foreground">No manipulation detected</p>
                    <p className="text-xs text-muted-foreground">Markets trading normally. Last scan: {formatTime(data?.scan_timestamp)}</p>
                  </CardContent>
                </Card>
              )}
              {filtered.map((signal, idx) => (
                <SignalCard
                  key={signal?.signal_id ?? idx}
                  signal={signal}
                  onClick={() => onSignalClick(signal)}
                  onAddWatchlist={onAddWatchlist}
                />
              ))}
            </div>
          </ScrollArea>

          {/* Summary */}
          {data?.scan_summary && (
            <div className="border-t border-border p-3 flex-shrink-0">
              <p className="text-xs text-muted-foreground">{data.scan_summary}</p>
            </div>
          )}
        </div>

        {/* Right: Market heatmap */}
        <div className="hidden lg:flex lg:w-[35%] flex-col">
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-3">
              {/* Overview cards */}
              <Card className="border-border">
                <CardHeader className="p-3 pb-1">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Market Overview</CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-1 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Institutional Bias</span>
                    <Badge className={cn(
                      'text-[10px]',
                      (overview?.overall_institutional_bias ?? '').toLowerCase() === 'bullish'
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : (overview?.overall_institutional_bias ?? '').toLowerCase() === 'bearish'
                        ? 'bg-red-500/20 text-red-400 border-red-500/30'
                        : 'bg-muted text-muted-foreground border-border'
                    )}>
                      {overview?.overall_institutional_bias ?? '--'}
                    </Badge>
                  </div>
                  <Separator />
                  <div>
                    <span className="text-muted-foreground">Nifty Trend</span>
                    <p className="text-foreground mt-0.5">{overview?.nifty_trend ?? '--'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Bank Nifty Trend</span>
                    <p className="text-foreground mt-0.5">{overview?.bank_nifty_trend ?? '--'}</p>
                  </div>
                  <Separator />
                  <div>
                    <span className="text-muted-foreground">Nifty Levels</span>
                    <p className="font-mono text-foreground mt-0.5">{overview?.key_levels_nifty ?? '--'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Bank Nifty Levels</span>
                    <p className="font-mono text-foreground mt-0.5">{overview?.key_levels_banknifty ?? '--'}</p>
                  </div>
                  <Separator />
                  <div>
                    <span className="text-muted-foreground">VIX Status</span>
                    <p className="text-foreground mt-0.5">{overview?.vix_status ?? '--'}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Sector activity */}
              <Card className="border-border">
                <CardHeader className="p-3 pb-1">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sector Activity</CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-1">
                  {sectors.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No sector data</p>
                  ) : (
                    <div className="space-y-2">
                      {sectors.map((sec, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <div className="flex-shrink-0 mt-0.5">
                            {(sec?.direction ?? '').toLowerCase() === 'bullish' ? (
                              <HiTrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (sec?.direction ?? '').toLowerCase() === 'bearish' ? (
                              <HiTrendingDown className="w-3.5 h-3.5 text-red-400" />
                            ) : (
                              <HiOutlineArrowUp className="w-3.5 h-3.5 text-muted-foreground rotate-90" />
                            )}
                          </div>
                          <div className="flex-1 text-xs">
                            <div className="flex justify-between">
                              <span className="font-medium text-foreground">{sec?.sector ?? '--'}</span>
                              <Badge className={cn(
                                'text-[10px]',
                                (sec?.direction ?? '').toLowerCase() === 'bullish'
                                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                  : (sec?.direction ?? '').toLowerCase() === 'bearish'
                                  ? 'bg-red-500/20 text-red-400 border-red-500/30'
                                  : 'bg-muted text-muted-foreground border-border'
                              )}>
                                {sec?.direction ?? '--'}
                              </Badge>
                            </div>
                            <p className="text-muted-foreground mt-0.5">{sec?.institutional_activity ?? '--'}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-2">
                <Card className="border-border">
                  <CardContent className="p-3 text-center">
                    <p className="text-2xl font-mono font-bold text-foreground">{data?.total_signals ?? 0}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Total Signals</p>
                  </CardContent>
                </Card>
                <Card className="border-border">
                  <CardContent className="p-3 text-center">
                    <p className="text-2xl font-mono font-bold text-emerald-400">{data?.high_confidence_count ?? 0}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">High Conf.</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}

function SignalDetailScreen({
  signal,
  onBack,
  onAddWatchlist,
}: {
  signal: Signal
  onBack: () => void
  onAddWatchlist: (instrument: string) => void
}) {
  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4 max-w-6xl">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack} className="gap-1">
            <HiOutlineArrowLeft className="w-4 h-4" /> Back
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <span className="text-lg font-semibold text-foreground">{signal?.instrument ?? '--'}</span>
          <DirectionBadge direction={signal?.direction} />
          <SignalTypeBadge type={signal?.signal_type} />
          {signal?.urgency === 'Immediate' && <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">URGENT</Badge>}
          <div className="ml-auto">
            <Button
              variant="outline"
              size="sm"
              className="gap-1 text-xs"
              onClick={() => onAddWatchlist(signal?.instrument ?? '')}
            >
              <HiOutlinePlus className="w-3.5 h-3.5" /> Watchlist
            </Button>
          </div>
        </div>

        {/* Key metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
          {[
            { label: 'Entry', value: formatPrice(signal?.entry_price), cls: 'text-foreground' },
            { label: 'Stop Loss', value: formatPrice(signal?.stop_loss), cls: 'text-red-400' },
            { label: 'Target 1', value: formatPrice(signal?.target_1), cls: 'text-emerald-400' },
            { label: 'Target 2', value: formatPrice(signal?.target_2), cls: 'text-emerald-400' },
            { label: 'R:R', value: signal?.risk_reward_ratio ?? '--', cls: 'text-foreground' },
            { label: 'Confidence', value: `${signal?.confidence ?? 0}%`, cls: getConfidenceTextColor(signal?.confidence) },
            { label: 'Horizon', value: signal?.time_horizon ?? '--', cls: 'text-foreground' },
          ].map((m, i) => (
            <Card key={i} className="border-border">
              <CardContent className="p-2 text-center">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{m.label}</p>
                <p className={cn('font-mono font-semibold text-sm', m.cls)}>{m.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Confidence bar */}
        <Card className="border-border">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">Confidence Score</span>
              <span className={cn('text-sm font-semibold font-mono', getConfidenceTextColor(signal?.confidence))}>{signal?.confidence ?? 0}%</span>
            </div>
            <Progress value={signal?.confidence ?? 0} className="h-2" />
            <div className="flex justify-between mt-1 text-[10px] text-muted-foreground">
              <span>{signal?.dimensions_confirmed ?? 0} dimensions confirmed</span>
              <span>Manipulation: {(signal?.manipulation_type ?? '').replace(/_/g, ' ')}</span>
            </div>
          </CardContent>
        </Card>

        {/* Three analysis panels */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <Card className="border-border">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide text-cyan-400 flex items-center gap-1.5">
                <HiOutlineChartBar className="w-4 h-4" /> Cash Market
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-1">
              <div className="text-xs text-foreground leading-relaxed">
                {renderMarkdown(signal?.cash_evidence ?? 'No cash market evidence available.')}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide text-amber-400 flex items-center gap-1.5">
                <HiTrendingUp className="w-4 h-4" /> Futures
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-1">
              <div className="text-xs text-foreground leading-relaxed">
                {renderMarkdown(signal?.futures_evidence ?? 'No futures evidence available.')}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide text-purple-400 flex items-center gap-1.5">
                <HiOutlineEye className="w-4 h-4" /> Options
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-1">
              <div className="text-xs text-foreground leading-relaxed">
                {renderMarkdown(signal?.options_evidence ?? 'No options evidence available.')}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Institutional reasoning */}
        <Card className="border-border border-l-4 border-l-primary">
          <CardHeader className="p-3 pb-1">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-primary flex items-center gap-1.5">
              <HiOutlineShieldCheck className="w-4 h-4" /> Institutional Reasoning
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-1">
            <div className="text-sm text-foreground leading-relaxed">
              {renderMarkdown(signal?.institutional_reasoning ?? 'No institutional reasoning available.')}
            </div>
          </CardContent>
        </Card>

        {/* Metadata */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground pb-4">
          <span>Signal ID: {signal?.signal_id ?? '--'}</span>
          <span>Urgency: {signal?.urgency ?? '--'}</span>
          <span>Manipulation: {(signal?.manipulation_type ?? '').replace(/_/g, ' ')}</span>
          <span>Scan: {formatTimestamp(signal?.scan_timestamp)}</span>
        </div>
      </div>
    </ScrollArea>
  )
}

function HistoryScreen({
  signalHistory,
  clearHistory,
  sampleMode,
}: {
  signalHistory: Signal[]
  clearHistory: () => void
  sampleMode: boolean
}) {
  const [dirFilter, setDirFilter] = useState('all')
  const [segFilter, setSegFilter] = useState('all')
  const displayHistory = sampleMode && signalHistory.length === 0 ? (SAMPLE_SCAN.signals ?? []).map((s) => ({ ...s, scan_timestamp: SAMPLE_SCAN.scan_timestamp, outcome: 'Active' })) : signalHistory

  const filtered = displayHistory.filter((s) => {
    if (dirFilter !== 'all' && (s?.direction ?? '').toUpperCase() !== dirFilter.toUpperCase()) return false
    if (segFilter !== 'all' && (s?.signal_type ?? '').toLowerCase() !== segFilter) return false
    return true
  })

  const totalSignals = filtered.length
  const buyCount = filtered.filter((s) => (s?.direction ?? '').toUpperCase() === 'BUY').length
  const sellCount = filtered.filter((s) => (s?.direction ?? '').toUpperCase() === 'SELL').length
  const highConfCount = filtered.filter((s) => (s?.confidence ?? 0) >= 75).length

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Signal History</h2>
          <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={clearHistory}>
            <HiOutlineTrash className="w-3.5 h-3.5" /> Clear
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <Card className="border-border">
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-mono font-bold text-foreground">{totalSignals}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Total Signals</p>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-mono font-bold text-emerald-400">{buyCount}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Buy Signals</p>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-mono font-bold text-red-400">{sellCount}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Sell Signals</p>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-mono font-bold text-primary">{highConfCount}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">High Confidence</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <HiOutlineFilter className="w-4 h-4 text-muted-foreground" />
          <Select value={segFilter} onValueChange={setSegFilter}>
            <SelectTrigger className="h-7 w-24 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Seg.</SelectItem>
              <SelectItem value="equity">Equity</SelectItem>
              <SelectItem value="f&o">F&O</SelectItem>
              <SelectItem value="commodity">Commodity</SelectItem>
              <SelectItem value="metal">Metal</SelectItem>
            </SelectContent>
          </Select>
          <Select value={dirFilter} onValueChange={setDirFilter}>
            <SelectTrigger className="h-7 w-20 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="BUY">Buy</SelectItem>
              <SelectItem value="SELL">Sell</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        {filtered.length === 0 ? (
          <Card className="border-border">
            <CardContent className="p-8 text-center">
              <HiOutlineClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No signal history yet. Run a scan to start building history.</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-border">
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Instrument</TableHead>
                    <TableHead className="text-xs">Dir.</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs text-right">Entry</TableHead>
                    <TableHead className="text-xs text-right">SL</TableHead>
                    <TableHead className="text-xs text-right">T1</TableHead>
                    <TableHead className="text-xs text-right">Conf.</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((s, i) => (
                    <TableRow key={s?.signal_id ?? i} className="border-border">
                      <TableCell className="text-xs font-mono">{formatTime(s?.scan_timestamp)}</TableCell>
                      <TableCell className="text-xs font-semibold">{s?.instrument ?? '--'}</TableCell>
                      <TableCell><DirectionBadge direction={s?.direction} /></TableCell>
                      <TableCell><SignalTypeBadge type={s?.signal_type} /></TableCell>
                      <TableCell className="text-xs text-right font-mono">{formatPrice(s?.entry_price)}</TableCell>
                      <TableCell className="text-xs text-right font-mono text-red-400">{formatPrice(s?.stop_loss)}</TableCell>
                      <TableCell className="text-xs text-right font-mono text-emerald-400">{formatPrice(s?.target_1)}</TableCell>
                      <TableCell className="text-xs text-right"><span className={cn('font-mono font-semibold', getConfidenceTextColor(s?.confidence))}>{s?.confidence ?? 0}%</span></TableCell>
                      <TableCell><Badge variant="outline" className="text-[10px]">{s?.outcome ?? 'Active'}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </ScrollArea>
  )
}

function WatchlistScreen({
  watchlist,
  setWatchlist,
  sampleMode,
}: {
  watchlist: WatchlistItem[]
  setWatchlist: React.Dispatch<React.SetStateAction<WatchlistItem[]>>
  sampleMode: boolean
}) {
  const [newInstrument, setNewInstrument] = useState('')
  const displayList = sampleMode && watchlist.length === 0 ? SAMPLE_WATCHLIST : watchlist

  const addItem = () => {
    if (!newInstrument.trim()) return
    const item: WatchlistItem = { instrument: newInstrument.trim().toUpperCase(), added: new Date().toISOString() }
    const updated = [...watchlist, item]
    setWatchlist(updated)
    localStorage.setItem('institutionedge_watchlist', JSON.stringify(updated))
    setNewInstrument('')
  }

  const removeItem = (instrument: string) => {
    const updated = watchlist.filter((w) => w.instrument !== instrument)
    setWatchlist(updated)
    localStorage.setItem('institutionedge_watchlist', JSON.stringify(updated))
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Watchlist</h2>
          <Badge variant="outline" className="text-xs">{displayList.length} instruments</Badge>
        </div>

        {/* Add instrument */}
        <div className="flex gap-2">
          <Input
            placeholder="Enter instrument (e.g. RELIANCE)"
            value={newInstrument}
            onChange={(e) => setNewInstrument(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
            className="h-8 text-sm"
          />
          <Button size="sm" onClick={addItem} className="gap-1">
            <HiOutlinePlus className="w-3.5 h-3.5" /> Add
          </Button>
        </div>

        {displayList.length === 0 ? (
          <Card className="border-border">
            <CardContent className="p-8 text-center">
              <HiOutlineEye className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Your watchlist is empty. Add instruments to monitor.</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-border">
                    <TableHead className="text-xs">Instrument</TableHead>
                    <TableHead className="text-xs">Last Signal</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs">Notes</TableHead>
                    <TableHead className="text-xs">Added</TableHead>
                    <TableHead className="text-xs w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayList.map((item, i) => (
                    <TableRow key={item.instrument + i} className="border-border">
                      <TableCell className="text-xs font-semibold text-foreground">{item.instrument}</TableCell>
                      <TableCell>{item.lastSignalDirection ? <DirectionBadge direction={item.lastSignalDirection} /> : <span className="text-xs text-muted-foreground">--</span>}</TableCell>
                      <TableCell>{item.lastSignalType ? <SignalTypeBadge type={item.lastSignalType} /> : <span className="text-xs text-muted-foreground">--</span>}</TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{item.notes ?? '--'}</TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">{formatTime(item.added)}</TableCell>
                      <TableCell>
                        <button
                          onClick={() => removeItem(item.instrument)}
                          className="p-1 rounded-sm hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <HiOutlineX className="w-3.5 h-3.5" />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </ScrollArea>
  )
}

function SettingsScreen({
  scheduleData,
  scheduleLoading,
  executionLogs,
  onToggleSchedule,
  onRefreshSchedule,
  onLoadLogs,
  onTriggerNow,
  filters,
  setFilters,
  scheduleId,
}: {
  scheduleData: Schedule | null
  scheduleLoading: boolean
  executionLogs: ExecutionLog[]
  onToggleSchedule: () => void
  onRefreshSchedule: () => void
  onLoadLogs: () => void
  onTriggerNow: () => void
  filters: { segment: string; confidence: number; direction: string }
  setFilters: React.Dispatch<React.SetStateAction<{ segment: string; confidence: number; direction: string }>>
  scheduleId: string
}) {
  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4 max-w-3xl">
        <h2 className="text-lg font-semibold text-foreground">Settings</h2>

        {/* Schedule Management */}
        <Card className="border-border border-l-4 border-l-primary">
          <CardHeader className="p-3 pb-1">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <HiOutlineClock className="w-4 h-4 text-primary" />
              Schedule Management
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-1 space-y-3">
            {scheduleLoading && !scheduleData ? (
              <div className="flex items-center gap-2 py-4">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">Loading schedule...</span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Auto-Scan Status</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className={cn('w-2 h-2 rounded-full', scheduleData?.is_active ? 'bg-emerald-400' : 'bg-red-400')} />
                      <span className="text-sm font-medium text-foreground">{scheduleData?.is_active ? 'Active' : 'Paused'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={scheduleData?.is_active ?? false}
                      onCheckedChange={onToggleSchedule}
                      disabled={scheduleLoading}
                    />
                    <span className="text-xs text-muted-foreground">{scheduleData?.is_active ? 'Pause' : 'Activate'}</span>
                  </div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-muted-foreground">Schedule</span>
                    <p className="font-mono text-foreground mt-0.5">{scheduleData?.cron_expression ? cronToHuman(scheduleData.cron_expression) : '--'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Cron Expression</span>
                    <p className="font-mono text-foreground mt-0.5">{scheduleData?.cron_expression ?? '--'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Timezone</span>
                    <p className="text-foreground mt-0.5">{scheduleData?.timezone ?? '--'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Next Run</span>
                    <p className="text-foreground mt-0.5">{scheduleData?.next_run_time ? formatTimestamp(scheduleData.next_run_time) : 'Not scheduled'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Last Run</span>
                    <p className="text-foreground mt-0.5">{scheduleData?.last_run_at ? formatTimestamp(scheduleData.last_run_at) : 'Never'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Last Run Success</span>
                    <p className="mt-0.5 flex items-center gap-1">
                      {scheduleData?.last_run_success === true ? (
                        <><HiOutlineCheckCircle className="w-3.5 h-3.5 text-emerald-400" /><span className="text-emerald-400">Success</span></>
                      ) : scheduleData?.last_run_success === false ? (
                        <><HiOutlineXCircle className="w-3.5 h-3.5 text-red-400" /><span className="text-red-400">Failed</span></>
                      ) : (
                        <span className="text-muted-foreground">--</span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={onRefreshSchedule} disabled={scheduleLoading}>
                    <HiOutlineRefresh className={cn('w-3.5 h-3.5', scheduleLoading && 'animate-spin')} /> Refresh
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={onTriggerNow} disabled={scheduleLoading}>
                    <HiOutlinePlay className="w-3.5 h-3.5" /> Trigger Now
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={onLoadLogs} disabled={scheduleLoading}>
                    <HiOutlineClipboardList className="w-3.5 h-3.5" /> View Logs
                  </Button>
                </div>
                <div className="text-[10px] text-muted-foreground">Schedule ID: {scheduleId}</div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Execution Logs */}
        {executionLogs.length > 0 && (
          <Card className="border-border">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Recent Executions</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-border">
                    <TableHead className="text-xs">Time</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Attempt</TableHead>
                    <TableHead className="text-xs">Response</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {executionLogs.map((log, i) => (
                    <TableRow key={log?.id ?? i} className="border-border">
                      <TableCell className="text-xs font-mono">{formatTimestamp(log?.executed_at)}</TableCell>
                      <TableCell>
                        {log?.success ? (
                          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">OK</Badge>
                        ) : (
                          <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px]">FAIL</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">{log?.attempt ?? '--'}/{log?.max_attempts ?? '--'}</TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{log?.error_message ?? (log?.response_status ? `HTTP ${log.response_status}` : '--')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Scan Preferences */}
        <Card className="border-border">
          <CardHeader className="p-3 pb-1">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <HiOutlineFilter className="w-4 h-4 text-muted-foreground" />
              Scan Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-2 space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Minimum Confidence Threshold</Label>
              <div className="flex items-center gap-3 mt-1.5">
                <Slider
                  value={[filters.confidence]}
                  onValueChange={(v) => setFilters((p) => ({ ...p, confidence: v[0] }))}
                  max={100}
                  min={0}
                  step={5}
                  className="flex-1"
                />
                <span className="font-mono text-sm text-foreground w-10 text-right">{filters.confidence}%</span>
              </div>
            </div>
            <Separator />
            <div>
              <Label className="text-xs text-muted-foreground">Default Segment Filter</Label>
              <Select value={filters.segment} onValueChange={(v) => setFilters((p) => ({ ...p, segment: v }))}>
                <SelectTrigger className="h-8 text-sm mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Segments</SelectItem>
                  <SelectItem value="equity">Equity</SelectItem>
                  <SelectItem value="f&o">F&O</SelectItem>
                  <SelectItem value="commodity">Commodity</SelectItem>
                  <SelectItem value="metal">Metal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Default Direction Filter</Label>
              <Select value={filters.direction} onValueChange={(v) => setFilters((p) => ({ ...p, direction: v }))}>
                <SelectTrigger className="h-8 text-sm mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Directions</SelectItem>
                  <SelectItem value="BUY">Buy Only</SelectItem>
                  <SelectItem value="SELL">Sell Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Agent Info */}
        <Card className="border-border">
          <CardHeader className="p-3 pb-1">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">System Agents</CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-1">
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-medium text-foreground">Market Intelligence Coordinator</span>
                  <p className="text-muted-foreground">Manager agent — orchestrates Cash, Futures, and Options analysis sub-agents</p>
                </div>
                <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px]">Manager</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-medium text-foreground">Cash Market Analyzer</span>
                  <p className="text-muted-foreground">Volume anomalies, block/bulk deals, delivery data</p>
                </div>
                <Badge variant="outline" className="text-[10px]">Sub-agent</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-medium text-foreground">Futures Market Analyzer</span>
                  <p className="text-muted-foreground">OI buildup, basis analysis, rollover patterns</p>
                </div>
                <Badge variant="outline" className="text-[10px]">Sub-agent</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-medium text-foreground">Options Chain Analyzer</span>
                  <p className="text-muted-foreground">Strike-wise OI, PCR, IV skew, max pain</p>
                </div>
                <Badge variant="outline" className="text-[10px]">Sub-agent</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  )
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function Page() {
  // Screen state
  const [activeScreen, setActiveScreen] = useState<ScreenType>('scanner')
  const [sampleMode, setSampleMode] = useState(false)

  // Scan state
  const [scanResult, setScanResult] = useState<ScanResult | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Signal detail
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null)

  // Filters
  const [filters, setFilters] = useState({ segment: 'all', confidence: 0, direction: 'all' })

  // History (localStorage)
  const [signalHistory, setSignalHistory] = useState<Signal[]>([])

  // Watchlist (localStorage)
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])

  // Schedule
  const [scheduleId, setScheduleId] = useState(INITIAL_SCHEDULE_ID)
  const [scheduleData, setScheduleData] = useState<Schedule | null>(null)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([])

  // Init: load from localStorage
  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem('institutionedge_history')
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory)
        if (Array.isArray(parsed)) setSignalHistory(parsed)
      }
    } catch { /* ignore */ }
    try {
      const savedWatchlist = localStorage.getItem('institutionedge_watchlist')
      if (savedWatchlist) {
        const parsed = JSON.parse(savedWatchlist)
        if (Array.isArray(parsed)) setWatchlist(parsed)
      }
    } catch { /* ignore */ }
  }, [])

  // Load schedule on mount
  const loadSchedule = useCallback(async () => {
    setScheduleLoading(true)
    try {
      const result = await listSchedules({ agentId: MANAGER_AGENT_ID })
      if (result.success && Array.isArray(result.schedules) && result.schedules.length > 0) {
        const sched = result.schedules[0]
        setScheduleData(sched)
        if (sched?.id) setScheduleId(sched.id)
      }
    } catch { /* ignore */ }
    setScheduleLoading(false)
  }, [])

  useEffect(() => {
    loadSchedule()
  }, [loadSchedule])

  // Scan handler
  const handleScan = useCallback(async () => {
    setIsScanning(true)
    setScanError(null)
    setActiveAgentId(MANAGER_AGENT_ID)
    try {
      const result = await callAIAgent(
        'Perform a comprehensive scan of all Indian market instruments. Analyze equity/cash market for volume anomalies and institutional block deals, futures market for OI buildups and basis deviations, and options chain for unusual OI concentration and IV skew anomalies. Cross-verify findings across all dimensions and generate actionable buy/sell signals for confirmed institutional manipulation patterns.',
        MANAGER_AGENT_ID
      )
      if (result.success && result?.response?.result) {
        const data = result.response.result as ScanResult
        setScanResult(data)
        // Save to history
        const signals = Array.isArray(data?.signals) ? data.signals : []
        if (signals.length > 0) {
          const withTimestamp = signals.map((s: Signal) => ({ ...s, scan_timestamp: data?.scan_timestamp }))
          const existing = signalHistory
          const updated = [...withTimestamp, ...existing].slice(0, 200)
          setSignalHistory(updated)
          localStorage.setItem('institutionedge_history', JSON.stringify(updated))
        }
      } else {
        setScanError(result?.error ?? 'Scan failed. Please try again.')
      }
    } catch (err) {
      setScanError('Network error. Please check your connection.')
    } finally {
      setIsScanning(false)
      setActiveAgentId(null)
    }
  }, [signalHistory])

  // Signal click
  const handleSignalClick = useCallback((signal: Signal) => {
    setSelectedSignal(signal)
    setActiveScreen('signal-detail')
  }, [])

  // Add to watchlist
  const addToWatchlist = useCallback((instrument: string) => {
    if (!instrument) return
    const exists = watchlist.some((w) => w.instrument === instrument)
    if (exists) return
    const item: WatchlistItem = { instrument, added: new Date().toISOString() }
    const updated = [...watchlist, item]
    setWatchlist(updated)
    localStorage.setItem('institutionedge_watchlist', JSON.stringify(updated))
  }, [watchlist])

  // Clear history
  const clearHistory = useCallback(() => {
    setSignalHistory([])
    localStorage.removeItem('institutionedge_history')
  }, [])

  // Schedule toggle
  const handleToggleSchedule = useCallback(async () => {
    if (!scheduleData) return
    setScheduleLoading(true)
    try {
      if (scheduleData.is_active) {
        await pauseSchedule(scheduleData.id)
      } else {
        await resumeSchedule(scheduleData.id)
      }
      await loadSchedule()
    } catch { /* ignore */ }
    setScheduleLoading(false)
  }, [scheduleData, loadSchedule])

  // Trigger now
  const handleTriggerNow = useCallback(async () => {
    if (!scheduleId) return
    setScheduleLoading(true)
    try {
      await triggerScheduleNow(scheduleId)
      await loadSchedule()
    } catch { /* ignore */ }
    setScheduleLoading(false)
  }, [scheduleId, loadSchedule])

  // Load logs
  const handleLoadLogs = useCallback(async () => {
    if (!scheduleId) return
    setScheduleLoading(true)
    try {
      const result = await getScheduleLogs(scheduleId, { limit: 20 })
      if (result.success && Array.isArray(result.executions)) {
        setExecutionLogs(result.executions)
      }
    } catch { /* ignore */ }
    setScheduleLoading(false)
  }, [scheduleId])

  // Render screen
  const renderScreen = () => {
    if (activeScreen === 'signal-detail' && selectedSignal) {
      return (
        <SignalDetailScreen
          signal={selectedSignal}
          onBack={() => setActiveScreen('scanner')}
          onAddWatchlist={addToWatchlist}
        />
      )
    }
    if (activeScreen === 'history') {
      return <HistoryScreen signalHistory={signalHistory} clearHistory={clearHistory} sampleMode={sampleMode} />
    }
    if (activeScreen === 'watchlist') {
      return (
        <WatchlistScreen
          watchlist={watchlist}
          setWatchlist={setWatchlist}
          sampleMode={sampleMode}
        />
      )
    }
    if (activeScreen === 'settings') {
      return (
        <SettingsScreen
          scheduleData={scheduleData}
          scheduleLoading={scheduleLoading}
          executionLogs={executionLogs}
          onToggleSchedule={handleToggleSchedule}
          onRefreshSchedule={loadSchedule}
          onLoadLogs={handleLoadLogs}
          onTriggerNow={handleTriggerNow}
          filters={filters}
          setFilters={setFilters}
          scheduleId={scheduleId}
        />
      )
    }
    // Default: scanner
    return (
      <ScannerScreen
        scanResult={scanResult}
        isScanning={isScanning}
        onScan={handleScan}
        onSignalClick={handleSignalClick}
        onAddWatchlist={addToWatchlist}
        filters={filters}
        setFilters={setFilters}
        sampleMode={sampleMode}
      />
    )
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <SidebarNav active={activeScreen} onChange={setActiveScreen} />

        {/* Main area */}
        <div className="flex-1 flex flex-col h-screen overflow-hidden">
          {/* Top header */}
          <header className="border-b border-border bg-card px-4 py-2 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <h1 className="text-sm font-semibold text-foreground tracking-tight">InstitutionEdge</h1>
              <Separator orientation="vertical" className="h-4" />
              <MarketStatusBadge status={scanResult?.market_status ?? (sampleMode ? 'open' : 'closed')} />
              {activeAgentId && (
                <div className="flex items-center gap-1.5 text-xs text-primary">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Agent active</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              {scanError && (
                <span className="text-xs text-destructive">{scanError}</span>
              )}
              <div className="flex items-center gap-1.5">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch
                  id="sample-toggle"
                  checked={sampleMode}
                  onCheckedChange={setSampleMode}
                />
              </div>
              <Separator orientation="vertical" className="h-4" />
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className={cn('w-1.5 h-1.5 rounded-full', scheduleData?.is_active ? 'bg-emerald-400' : 'bg-muted-foreground')} />
                <span>Auto-scan {scheduleData?.is_active ? 'ON' : 'OFF'}</span>
              </div>
            </div>
          </header>

          {/* Content */}
          <main className="flex-1 overflow-hidden">
            {renderScreen()}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
