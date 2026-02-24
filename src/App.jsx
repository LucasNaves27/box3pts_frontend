import { useState, useEffect, useRef, useCallback } from 'react'

// ─── URLs do backend (lidas do .env) ──────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_BASE || '/api/v1'
const WS_URL   = import.meta.env.VITE_WS_URL   || `ws://${window.location.host}/ws`

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt  = (v, d = 2)  => v != null ? Number(v).toFixed(d) : '—'
const fmtp = (v)          => v != null ? `${Number(v).toFixed(2)}%` : '—'
const fmtc = (v)          => v != null ? `${Number(v).toFixed(3)}%` : '—'
const cdiColor = (v) => {
  if (v == null) return '#4a5568'
  if (v >= 104)  return '#3ddc97'
  if (v >= 102)  return '#ffd93d'
  if (v >= 100)  return '#ff9f43'
  return '#ff6b6b'
}

// ─── CSS em JS ────────────────────────────────────────────────────────────────
const G = {
  bg:      '#09090f',
  surface: '#0f1118',
  panel:   '#141828',
  border:  '#1e2840',
  text:    '#b8cce0',
  muted:   '#4a5f80',
  blue:    '#4da6ff',
  green:   '#3ddc97',
  orange:  '#ff9f43',
  red:     '#ff6b6b',
  yellow:  '#ffd93d',
}

const globalStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Rajdhani:wght@400;500;600;700&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${G.bg}; color: ${G.text}; font-family: 'Rajdhani', sans-serif; overflow-x: hidden; }
  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: ${G.surface}; }
  ::-webkit-scrollbar-thumb { background: ${G.border}; border-radius: 2px; }
  .mono { font-family: 'Share Tech Mono', monospace; }

  @keyframes blink-green  { 0%,100%{background:transparent} 50%{background:rgba(61,220,151,0.12)} }
  @keyframes blink-orange { 0%,100%{background:transparent} 50%{background:rgba(255,159,67,0.12)} }
  @keyframes blink-both   { 0%,100%{background:transparent} 50%{background:rgba(255,217,61,0.1)}  }
  @keyframes pulse-dot    { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.4;transform:scale(0.7)} }
  @keyframes slide-in     { from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }
  @keyframes tick-flash   { 0%{opacity:1} 30%{opacity:0.3} 100%{opacity:1} }

  .row-fin  { animation: blink-green  1.2s infinite; }
  .row-rev  { animation: blink-orange 1.2s infinite; }
  .row-both { animation: blink-both   0.9s infinite; }
  .alert-item { animation: slide-in 0.3s ease; }
  .tick-flash { animation: tick-flash 0.15s ease; }
`

// ─── Componente: Header ───────────────────────────────────────────────────────
function Header({ wsStatus, tick, alertCount, config, onConfigChange }) {
  const [editTarget, setEditTarget] = useState(false)
  const [finTarget, setFinTarget]   = useState('')
  const [revTarget, setRevTarget]   = useState('')

  const dotColor = wsStatus === 'connected' ? G.green : wsStatus === 'connecting' ? G.yellow : G.red
  const dotLabel = wsStatus === 'connected' ? 'AO VIVO' : wsStatus === 'connecting' ? 'CONECTANDO' : 'OFFLINE'

  const saveConfig = async () => {
    const body = {}
    if (finTarget) body.target_fin_cdi_pct = parseFloat(finTarget)
    if (revTarget) body.target_rev_cdi_pct = parseFloat(revTarget)
    if (Object.keys(body).length === 0) { setEditTarget(false); return }
    try {
      const r = await fetch(`${API_BASE}/config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await r.json()
      onConfigChange(data)
      setEditTarget(false)
      setFinTarget('')
      setRevTarget('')
    } catch (e) { console.error('Config update failed:', e) }
  }

  return (
    <header style={{ background: G.panel, borderBottom: `1px solid ${G.border}`, padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 28, height: 28, background: 'linear-gradient(135deg, #1a3a6a, #0a2040)', border: `1px solid ${G.blue}`, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>◈</div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', letterSpacing: 2 }}>BOX 3 PONTAS</div>
          <div style={{ fontSize: 10, color: G.muted, letterSpacing: 3 }}>MONITOR B3</div>
        </div>
      </div>

      <div style={{ width: 1, height: 36, background: G.border, margin: '0 4px' }} />

      {/* Status WS */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: dotColor, animation: wsStatus === 'connected' ? 'pulse-dot 1.5s infinite' : 'none' }} />
        <span className="mono" style={{ fontSize: 11, color: dotColor }}>{dotLabel}</span>
      </div>

      {/* Tick counter */}
      <div className="mono" style={{ fontSize: 11, color: G.muted }}>
        TICK <span style={{ color: G.text }} key={tick}>{String(tick).padStart(4, '0')}</span>
      </div>

      <div style={{ flex: 1 }} />

      {/* Alerts badge */}
      {alertCount > 0 && (
        <div style={{ background: 'rgba(255,217,61,0.1)', border: `1px solid ${G.yellow}`, borderRadius: 6, padding: '4px 12px', fontSize: 12, color: G.yellow }}>
          ⚡ {alertCount} ALERTA{alertCount > 1 ? 'S' : ''}
        </div>
      )}

      {/* Config targets */}
      {!editTarget ? (
        <div
          onClick={() => setEditTarget(true)}
          style={{ cursor: 'pointer', background: G.surface, border: `1px solid ${G.border}`, borderRadius: 6, padding: '5px 12px', fontSize: 12, color: G.muted, display: 'flex', gap: 12 }}
          title="Clique para editar targets"
        >
          <span>FIN <span style={{ color: G.green }}>{config?.target_fin_cdi_pct?.toFixed(0)}%</span></span>
          <span>REV <span style={{ color: G.orange }}>{config?.target_rev_cdi_pct?.toFixed(0)}%</span></span>
          <span style={{ fontSize: 10 }}>✏️</span>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: G.muted }}>FIN%CDI</span>
          <input value={finTarget} onChange={e => setFinTarget(e.target.value)} placeholder={config?.target_fin_cdi_pct}
            style={{ width: 60, background: G.surface, border: `1px solid ${G.green}`, borderRadius: 4, color: G.green, fontSize: 12, padding: '4px 6px', fontFamily: 'Share Tech Mono' }} />
          <span style={{ fontSize: 11, color: G.muted }}>REV%CDI</span>
          <input value={revTarget} onChange={e => setRevTarget(e.target.value)} placeholder={config?.target_rev_cdi_pct}
            style={{ width: 60, background: G.surface, border: `1px solid ${G.orange}`, borderRadius: 4, color: G.orange, fontSize: 12, padding: '4px 6px', fontFamily: 'Share Tech Mono' }} />
          <button onClick={saveConfig} style={{ background: G.green, border: 'none', borderRadius: 4, color: '#000', fontSize: 11, fontWeight: 700, padding: '4px 10px', cursor: 'pointer' }}>OK</button>
          <button onClick={() => setEditTarget(false)} style={{ background: 'transparent', border: `1px solid ${G.border}`, borderRadius: 4, color: G.muted, fontSize: 11, padding: '4px 10px', cursor: 'pointer' }}>✕</button>
        </div>
      )}
    </header>
  )
}

// ─── Componente: Alert Toast ──────────────────────────────────────────────────
function AlertPanel({ alerts }) {
  if (alerts.length === 0) return null
  return (
    <div style={{ padding: '8px 20px', background: G.panel, borderBottom: `1px solid ${G.border}`, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {alerts.map((a, i) => (
        <div key={i} className="alert-item" style={{
          background: a.alert === 'FIN' ? 'rgba(61,220,151,0.08)' : a.alert === 'REV' ? 'rgba(255,159,67,0.08)' : 'rgba(255,217,61,0.08)',
          border: `1px solid ${a.alert === 'FIN' ? G.green : a.alert === 'REV' ? G.orange : G.yellow}`,
          borderRadius: 6, padding: '4px 12px', fontSize: 12, display: 'flex', gap: 8, alignItems: 'center'
        }}>
          <span style={{ color: a.alert === 'FIN' ? G.green : a.alert === 'REV' ? G.orange : G.yellow }}>⚡</span>
          <span style={{ color: '#fff', fontWeight: 600 }}>{a.ticker}</span>
          <span style={{ color: G.muted }}>K{fmt(a.strike)} {a.expiry}</span>
          {a.fin_cdi_pct && <span style={{ color: G.green }}>FIN {fmtp(a.fin_cdi_pct)} CDI</span>}
          {a.rev_cdi_pct && <span style={{ color: G.orange }}>REV {fmtp(a.rev_cdi_pct)} CDI</span>}
        </div>
      ))}
    </div>
  )
}

// ─── Componente: Filtros ──────────────────────────────────────────────────────
function FilterBar({ filter, setFilter, tickers, expirations }) {
  return (
    <div style={{ padding: '8px 20px', background: G.surface, borderBottom: `1px solid ${G.border}`, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
      <span className="mono" style={{ fontSize: 10, color: G.muted }}>FILTROS</span>

      <select value={filter.ticker} onChange={e => setFilter(f => ({ ...f, ticker: e.target.value }))}
        style={{ background: G.panel, border: `1px solid ${G.border}`, borderRadius: 4, color: G.text, fontSize: 12, padding: '4px 8px', cursor: 'pointer' }}>
        <option value="">Todos os papéis</option>
        {tickers.map(t => <option key={t} value={t}>{t}</option>)}
      </select>

      <select value={filter.expiry} onChange={e => setFilter(f => ({ ...f, expiry: e.target.value }))}
        style={{ background: G.panel, border: `1px solid ${G.border}`, borderRadius: 4, color: G.text, fontSize: 12, padding: '4px 8px', cursor: 'pointer' }}>
        <option value="">Todos os vencimentos</option>
        {expirations.map(e => <option key={e} value={e}>{e}</option>)}
      </select>

      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: G.muted, cursor: 'pointer' }}>
        <input type="checkbox" checked={filter.alertsOnly} onChange={e => setFilter(f => ({ ...f, alertsOnly: e.target.checked }))} />
        Apenas alertas
      </label>

      <div style={{ flex: 1 }} />
      <span className="mono" style={{ fontSize: 10, color: G.muted }}>SIZE</span>
      <span className="mono" style={{ fontSize: 11, color: G.yellow }}>R$ 2.000.000</span>
    </div>
  )
}

// ─── Componente: Cabeçalho da tabela ─────────────────────────────────────────
function TableHeader() {
  const th = (label, w, align = 'right', color = G.muted) => (
    <th style={{ width: w, textAlign: align, padding: '6px 8px', fontSize: 10, fontWeight: 600, letterSpacing: 1, color, borderBottom: `1px solid ${G.border}`, whiteSpace: 'nowrap' }}>
      {label}
    </th>
  )
  return (
    <thead>
      <tr style={{ background: G.panel }}>
        {th('PAPEL',    80,  'left')}
        {th('CALL',     80,  'left', G.blue)}
        {th('PUT',      80,  'left', G.orange)}
        {th('STRIKE',   70)}
        {th('VENC',     60)}
        {th('DU',       40)}
        {th('DI%',      55,  'right', G.muted)}
        <th colSpan={4} style={{ textAlign: 'center', padding: '6px 8px', fontSize: 10, fontWeight: 700, color: G.green, borderBottom: `1px solid ${G.border}`, letterSpacing: 2 }}>
          ▲ FINANCIAMENTO
        </th>
        <th colSpan={4} style={{ textAlign: 'center', padding: '6px 8px', fontSize: 10, fontWeight: 700, color: G.orange, borderBottom: `1px solid ${G.border}`, letterSpacing: 2 }}>
          ▼ REVERSÃO
        </th>
      </tr>
      <tr style={{ background: '#0c1020' }}>
        {[...Array(7)].map((_, i) => <td key={i} />)}
        {th('CUSTO',    75)}
        {th('TAXA',     65,  'right', G.green)}
        {th('% CDI',    65,  'right', G.green)}
        {th('EDGE',     65,  'right', G.green)}
        {th('RECEBE',   75)}
        {th('TAXA',     65,  'right', G.orange)}
        {th('% CDI',    65,  'right', G.orange)}
        {th('EDGE',     65,  'right', G.orange)}
      </tr>
    </thead>
  )
}

// ─── Componente: Linha da tabela ──────────────────────────────────────────────
function TableRow({ r, lines }) {
  const line = lines.find(l => l.id === r.line_id) || {}
  const rowClass = r.fin_alert && r.rev_alert ? 'row-both' : r.fin_alert ? 'row-fin' : r.rev_alert ? 'row-rev' : ''

  const td = (content, color = G.text, extra = {}) => (
    <td style={{ padding: '5px 8px', fontSize: 12, textAlign: 'right', color, borderBottom: `1px solid ${G.border}`, ...extra }}>
      {content}
    </td>
  )

  return (
    <tr className={`mono ${rowClass}`} style={{ borderBottom: `1px solid ${G.border}`, transition: 'background 0.15s' }}>
      <td style={{ padding: '5px 8px', fontSize: 12, color: '#fff', fontWeight: 600, borderBottom: `1px solid ${G.border}` }}>{r.ticker}</td>
      <td style={{ padding: '5px 8px', fontSize: 10, color: G.blue,   borderBottom: `1px solid ${G.border}` }}>{line.call_code || '—'}</td>
      <td style={{ padding: '5px 8px', fontSize: 10, color: G.orange, borderBottom: `1px solid ${G.border}` }}>{line.put_code  || '—'}</td>
      {td(fmt(r.strike), G.text)}
      {td(r.expiry_label, G.muted)}
      {td(r.du, G.muted)}
      {td(fmtc(r.di_rate ? r.di_rate * 100 : null), G.muted)}

      {/* FINANCIAMENTO */}
      {td(fmt(r.fin_cost), G.text)}
      {td(r.fin_rate_adj != null ? `${(r.fin_rate_adj * 100).toFixed(3)}%` : '—', G.green)}
      {td(
        r.fin_cdi_pct != null
          ? <span style={{ color: cdiColor(r.fin_cdi_pct), fontWeight: r.fin_alert ? 700 : 400 }}>{fmtp(r.fin_cdi_pct)}</span>
          : '—'
      )}
      {td(r.fin_edge != null ? <span style={{ color: r.fin_edge > 0 ? G.green : G.red }}>{fmt(r.fin_edge, 3)}</span> : '—')}

      {/* REVERSÃO */}
      {td(fmt(r.rev_receive), G.text)}
      {td(r.rev_rate_adj != null ? `${(r.rev_rate_adj * 100).toFixed(3)}%` : '—', G.orange)}
      {td(
        r.rev_cdi_pct != null
          ? <span style={{ color: cdiColor(r.rev_cdi_pct), fontWeight: r.rev_alert ? 700 : 400 }}>{fmtp(r.rev_cdi_pct)}</span>
          : '—'
      )}
      {td(r.rev_edge != null ? <span style={{ color: r.rev_edge > 0 ? G.green : G.red }}>{fmt(r.rev_edge, 3)}</span> : '—')}
    </tr>
  )
}

// ─── Componente: Tabela ───────────────────────────────────────────────────────
function MonitorTable({ results, lines, filter }) {
  const filtered = results.filter(r => {
    if (filter.ticker && r.ticker !== filter.ticker) return false
    if (filter.expiry && r.expiry_label !== filter.expiry) return false
    if (filter.alertsOnly && !r.fin_alert && !r.rev_alert) return false
    return true
  })

  return (
    <div style={{ overflowX: 'auto', flex: 1 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
        <TableHeader />
        <tbody>
          {filtered.length === 0 ? (
            <tr>
              <td colSpan={15} style={{ textAlign: 'center', padding: 40, color: G.muted, fontSize: 13 }}>
                {results.length === 0 ? 'Aguardando dados do backend...' : 'Nenhuma linha com os filtros aplicados'}
              </td>
            </tr>
          ) : (
            filtered.map(r => <TableRow key={r.line_id} r={r} lines={lines} />)
          )}
        </tbody>
      </table>
    </div>
  )
}

// ─── Componente: Status Bar ───────────────────────────────────────────────────
function StatusBar({ results, filter }) {
  const total    = results.length
  const visible  = results.filter(r => {
    if (filter.ticker && r.ticker !== filter.ticker) return false
    if (filter.expiry && r.expiry_label !== filter.expiry) return false
    if (filter.alertsOnly && !r.fin_alert && !r.rev_alert) return false
    return true
  }).length
  const alerts   = results.filter(r => r.fin_alert || r.rev_alert).length

  return (
    <div style={{ background: G.panel, borderTop: `1px solid ${G.border}`, padding: '6px 20px', display: 'flex', gap: 20, alignItems: 'center' }}>
      <span className="mono" style={{ fontSize: 10, color: G.muted }}>LINHAS: <span style={{ color: G.text }}>{visible}/{total}</span></span>
      <span className="mono" style={{ fontSize: 10, color: G.muted }}>ALERTAS: <span style={{ color: alerts > 0 ? G.yellow : G.muted }}>{alerts}</span></span>
      <div style={{ flex: 1 }} />
      <span className="mono" style={{ fontSize: 10, color: G.muted }}>BOX 3 PONTAS MONITOR v2.0 © 2026</span>
    </div>
  )
}

// ─── APP PRINCIPAL ────────────────────────────────────────────────────────────
export default function App() {
  const [wsStatus,  setWsStatus]  = useState('connecting')
  const [tick,      setTick]      = useState(0)
  const [results,   setResults]   = useState([])
  const [lines,     setLines]     = useState([])
  const [config,    setConfig]    = useState({ target_fin_cdi_pct: 103, target_rev_cdi_pct: 103 })
  const [alerts,    setAlerts]    = useState([])
  const [filter,    setFilter]    = useState({ ticker: '', expiry: '', alertsOnly: false })

  const wsRef       = useRef(null)
  const reconnectRef = useRef(null)

  // Derivados para os filtros
  const tickers     = [...new Set(results.map(r => r.ticker))].sort()
  const expirations = [...new Set(results.map(r => r.expiry_label))].sort()
  const alertCount  = results.filter(r => r.fin_alert || r.rev_alert).length

  // Conecta ao WebSocket
  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    setWsStatus('connecting')
    const ws = new WebSocket(WS_URL)
    wsRef.current = ws

    ws.onopen = () => {
      setWsStatus('connected')
      if (reconnectRef.current) { clearTimeout(reconnectRef.current); reconnectRef.current = null }
    }

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data)

        if (msg.type === 'snapshot') {
          setResults(msg.payload.results || [])
          if (msg.payload.config) setConfig(msg.payload.config)
        }

        if (msg.type === 'update') {
          setTick(msg.payload.tick || 0)
          setResults(msg.payload.results || [])
        }

        if (msg.type === 'alert') {
          setAlerts(prev => {
            const next = [msg.payload, ...prev].slice(0, 8) // máximo 8 alertas visíveis
            return next
          })
        }

      } catch (e) { console.error('WS parse error:', e) }
    }

    ws.onclose = () => {
      setWsStatus('disconnected')
      // Reconecta em 3 segundos
      reconnectRef.current = setTimeout(connect, 3000)
    }

    ws.onerror = () => {
      setWsStatus('disconnected')
      ws.close()
    }
  }, [])

  // Busca as BoxLines (códigos de Call/Put) uma vez
  const fetchLines = useCallback(async () => {
    try {
      for (const ticker of ['VBBR3', 'PETR4', 'VALE3', 'ITUB4', 'BBDC4']) {
        const r = await fetch(`${API_BASE}/options/${ticker}`)
        if (!r.ok) continue
        const opts = await r.json()
        // Agrupa Call+Put por (strike, expiry) para montar BoxLines
        const groups = {}
        for (const opt of opts) {
          const key = `${ticker}-${opt.strike}-${opt.expiry_date}`
          if (!groups[key]) groups[key] = { id: key }
          if (opt.option_type === 'CALL') groups[key].call_code = opt.code
          else groups[key].put_code = opt.code
        }
        setLines(prev => [...prev.filter(l => !l.id.startsWith(ticker)), ...Object.values(groups)])
      }
    } catch (e) { /* silencioso */ }
  }, [])

  // Busca config inicial
  const fetchConfig = useCallback(async () => {
    try {
      const r = await fetch(`${API_BASE}/config`)
      if (r.ok) setConfig(await r.json())
    } catch (e) { /* silencioso */ }
  }, [])

  useEffect(() => {
    connect()
    fetchConfig()
    fetchLines()
    return () => {
      wsRef.current?.close()
      if (reconnectRef.current) clearTimeout(reconnectRef.current)
    }
  }, [])

  return (
    <>
      <style>{globalStyle}</style>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: G.bg }}>
        <Header
          wsStatus={wsStatus}
          tick={tick}
          alertCount={alertCount}
          config={config}
          onConfigChange={setConfig}
        />
        <AlertPanel alerts={alerts} />
        <FilterBar
          filter={filter}
          setFilter={setFilter}
          tickers={tickers}
          expirations={expirations}
        />
        <MonitorTable results={results} lines={lines} filter={filter} />
        <StatusBar results={results} filter={filter} />
      </div>
    </>
  )
}
