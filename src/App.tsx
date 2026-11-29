import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, BarChart3, Bell, BookOpen, CalendarDays, Check, ChevronDown, CircleHelp,
  ClipboardList, CreditCard, Database, Edit3, Filter, Globe2, HelpCircle, IndianRupee, LayoutDashboard, ListFilter, Menu, Mic,
  MicOff, Package, Pencil, Plus, Receipt, RotateCcw, Search, Settings, ShoppingBag, Sparkles, Store, Trash2, TrendingUp, Truck,
  UserRound, WalletCards, X, Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { languages, makeTranslator } from './lib/i18n'
import {
  addStock, archiveProduct, calculateMetrics, createExpense, createSale, emptyWorkspace, formatCompactMoney, formatDateTime, formatMoney, getDates,
  getLanguage, getMode, getVoiceConsent, loadWorkspace, productMatches, resetWorkspace, saveWorkspace, seededProductSaleItem, setLanguage,
  setMode, setVoiceConsent, upsertProduct, voidExpense, voidSale,
} from './lib/storage'
import { browserSpeechSupported, createSpeechRecognition, parseCommand } from './lib/voice'
import type {
  DataMode, DateRange, Expense, ExpenseCategory, LanguageCode, PaymentMethod, ParsedVoiceCommand, Product, SaleItem, WorkspaceData,
} from './lib/types'

const navItems: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'overview', icon: LayoutDashboard },
  { id: 'sales', label: 'sales', icon: ShoppingBag },
  { id: 'inventory', label: 'inventory', icon: Package },
  { id: 'expenses', label: 'expenses', icon: Receipt },
  { id: 'assistant', label: 'voiceAssistant', icon: Mic },
  { id: 'settings', label: 'settings', icon: Settings },
]

type View = 'overview' | 'sales' | 'inventory' | 'expenses' | 'assistant' | 'settings'
type FlashTone = 'success' | 'error' | 'info'
type Flash = { tone: FlashTone; message: string } | null

const categoryKeys: { value: ExpenseCategory; label: string }[] = [
  { value: 'rent', label: 'rent' }, { value: 'electricity', label: 'electricity' }, { value: 'transportation', label: 'transportation' },
  { value: 'staff', label: 'staff' }, { value: 'purchases', label: 'purchases' }, { value: 'packaging', label: 'packaging' },
  { value: 'maintenance', label: 'maintenance' }, { value: 'internet', label: 'internet' }, { value: 'other', label: 'otherCategory' },
]

const today = () => new Date().toISOString().slice(0, 10)
const emptyItem = (): SaleItem => ({ productId: null, productName: '', quantity: 1, unitPrice: 0, unitCost: null, lineTotal: 0 })

function App() {
  const [mode, setModeState] = useState<DataMode>(() => getMode())
  const [language, setLanguageState] = useState<LanguageCode>(() => getLanguage() as LanguageCode)
  const [workspace, setWorkspace] = useState<WorkspaceData>(() => loadWorkspace(mode))
  const [view, setView] = useState<View>('overview')
  const [periodKey, setPeriodKey] = useState<DateRange['key']>('today')
  const [customStart, setCustomStart] = useState(today())
  const [customEnd, setCustomEnd] = useState(today())
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [flash, setFlash] = useState<Flash>(null)
  const submissionGuard = useRef(false)
  const t = makeTranslator(language)

  useEffect(() => {
    document.documentElement.lang = language === 'en' ? 'en-IN' : language
    setLanguage(language)
  }, [language])

  useEffect(() => {
    if (flash) {
      const timeout = window.setTimeout(() => setFlash(null), 4200)
      return () => window.clearTimeout(timeout)
    }
  }, [flash])

  const dates = getDates(periodKey, customStart, customEnd)
  const metrics = useMemo(() => calculateMetrics(workspace, dates.start, dates.end), [workspace, dates.start, dates.end])

  const persist = (next: WorkspaceData) => {
    setWorkspace(next)
    if (!saveWorkspace(mode, next)) notify('error', 'This browser could not save the latest change. Check storage permissions and try again.')
  }

  const notify = (tone: FlashTone, message: string) => setFlash({ tone, message })

  const switchMode = (nextMode: DataMode) => {
    setMode(nextMode)
    setModeState(nextMode)
    setWorkspace(loadWorkspace(nextMode))
    notify('info', nextMode === 'demo' ? t('demoNotice') : t('localOnlyDetail'))
  }

  const changeLanguage = (next: LanguageCode) => {
    setLanguageState(next)
    notify('success', `${languages.find((item) => item.code === next)?.native} selected`)
  }

  const handleSale = (input: Parameters<typeof createSale>[1]) => {
    if (submissionGuard.current) return false
    submissionGuard.current = true
    window.setTimeout(() => { submissionGuard.current = false }, 450)
    const result = createSale(workspace, input)
    if (result.error) { notify('error', result.error); return false }
    persist(result.workspace)
    notify('success', `${t('saleSaved')} · ${formatMoney(result.sale.total)}`)
    return true
  }

  const handleExpense = (input: Parameters<typeof createExpense>[1]) => {
    if (submissionGuard.current) return false
    submissionGuard.current = true
    window.setTimeout(() => { submissionGuard.current = false }, 450)
    const result = createExpense(workspace, input)
    if (result.error) { notify('error', result.error); return false }
    persist(result.workspace)
    notify('success', `${t('expenseSaved')} · ${formatMoney(result.expense.amount)}`)
    return true
  }

  const handleProduct = (input: Parameters<typeof upsertProduct>[1]) => {
    if (submissionGuard.current) return false
    submissionGuard.current = true
    window.setTimeout(() => { submissionGuard.current = false }, 450)
    const result = upsertProduct(workspace, input)
    if (result.error) { notify('error', result.error); return false }
    persist(result.workspace)
    notify('success', t('productSaved'))
    return true
  }

  const handleStock = (input: Parameters<typeof addStock>[1]) => {
    if (submissionGuard.current) return false
    submissionGuard.current = true
    window.setTimeout(() => { submissionGuard.current = false }, 450)
    const result = addStock(workspace, input)
    if (result.error) { notify('error', result.error); return false }
    persist(result.workspace)
    notify('success', t('stockUpdated'))
    return true
  }

  const voidSaleRecord = (id: string) => {
    if (!window.confirm('Void this sale? The action will be saved in the audit history.')) return
    persist(voidSale(workspace, id))
    notify('info', 'Sale voided and itemized stock restored.')
  }

  const voidExpenseRecord = (id: string) => {
    if (!window.confirm('Void this expense? The action will be saved in the audit history.')) return
    persist(voidExpense(workspace, id))
    notify('info', 'Expense voided.')
  }

  const archiveProductRecord = (id: string) => {
    if (!window.confirm('Archive this product? Existing sale history will be kept.')) return
    persist(archiveProduct(workspace, id))
    notify('info', 'Product archived.')
  }

  const resetCurrent = () => {
    if (!window.confirm(t('resetConfirm'))) return
    resetWorkspace(mode)
    persist(loadWorkspace(mode))
    notify('info', mode === 'demo' ? 'Demo data reset.' : 'My workspace reset.')
  }

  const openQuick = (target: View) => {
    setAssistantOpen(false)
    setView(target)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <BrandMark />
        <div className="workspace-switcher">
          <div className="workspace-label"><span className="status-dot" /> {mode === 'demo' ? t('demoWorkspace') : t('myWorkspace')}</div>
          <div className="workspace-switch-actions">
            <button className={mode === 'demo' ? 'active' : ''} onClick={() => switchMode('demo')}>Demo</button>
            <button className={mode === 'mine' ? 'active' : ''} onClick={() => switchMode('mine')}>My data</button>
          </div>
        </div>
        <nav className="main-nav" aria-label="Main navigation">
          <span className="nav-overline">WORKSPACE</span>
          {navItems.map((item) => <NavButton key={item.id} item={item} active={view === item.id} label={t(item.label)} onClick={() => { setAssistantOpen(false); setView(item.id) }} />)}
        </nav>
        <div className="sidebar-footer">
          <div className="offline-card"><Database size={16} /><div><strong>{t('localOnly')}</strong><span>{t('localOnlyDetail')}</span></div></div>
          <button className="help-link" onClick={() => { setView('settings'); setAssistantOpen(false) }}><CircleHelp size={16} /> {t('youAreSafe')}</button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><BrandMark compact /></div>
          <div className="breadcrumbs"><span>DukaanDost</span><span>/</span><strong>{t(navItems.find((item) => item.id === view)?.label ?? 'overview')}</strong></div>
          <div className="topbar-actions">
            <div className="language-select-wrap"><Globe2 size={16} /><select aria-label={t('language')} value={language} onChange={(event) => changeLanguage(event.target.value as LanguageCode)}>{languages.map((item) => <option key={item.code} value={item.code}>{item.native}</option>)}</select><ChevronDown size={14} /></div>
            <button className="icon-button" aria-label="Notifications"><Bell size={18} /><span className="notification-dot" /></button>
            <button className="profile-chip" onClick={() => { setView('settings'); setAssistantOpen(false) }}><span className="avatar"><UserRound size={15} /></span><span className="profile-name">Shop owner</span><ChevronDown size={14} /></button>
          </div>
        </header>

        <div className="page-content">
          {mode === 'demo' && <div className="demo-banner"><Sparkles size={16} /><span><strong>{t('demoWorkspace')}</strong> · {t('demoNotice')}</span><button onClick={() => switchMode('mine')}>{t('switchToMine')}</button></div>}
          {flash && <div className={`flash ${flash.tone}`} role="status"><span className="flash-mark">{flash.tone === 'success' ? <Check size={15} /> : flash.tone === 'error' ? <AlertTriangle size={15} /> : <Activity size={15} />}</span><span>{flash.message}</span><button onClick={() => setFlash(null)} aria-label="Dismiss"><X size={15} /></button></div>}

          {view === 'overview' && <OverviewView workspace={workspace} metrics={metrics} dates={dates} periodKey={periodKey} setPeriodKey={setPeriodKey} customStart={customStart} customEnd={customEnd} setCustomStart={setCustomStart} setCustomEnd={setCustomEnd} t={t} onQuick={openQuick} />}
          {view === 'sales' && <SalesView workspace={workspace} t={t} onSave={handleSale} onVoid={voidSaleRecord} />}
          {view === 'inventory' && <InventoryView workspace={workspace} t={t} onSaveProduct={handleProduct} onStock={handleStock} onArchive={archiveProductRecord} />}
          {view === 'expenses' && <ExpensesView workspace={workspace} t={t} onSave={handleExpense} onVoid={voidExpenseRecord} />}
          {view === 'assistant' && <AssistantView workspace={workspace} language={language} voiceConsent={getVoiceConsent()} t={t} onSale={handleSale} onExpense={handleExpense} onStock={handleStock} onNavigate={openQuick} />}
          {view === 'settings' && <SettingsView mode={mode} language={language} t={t} onLanguage={changeLanguage} voiceConsent={getVoiceConsent()} onVoiceConsent={(value) => { setVoiceConsent(value); notify('success', value ? 'Browser speech recognition enabled.' : 'Browser speech recognition disabled.') }} onReset={resetCurrent} onSwitchMode={switchMode} />}
        </div>
      </main>

      <button className={`floating-voice ${assistantOpen ? 'is-open' : ''}`} onClick={() => { setAssistantOpen(true); setView('assistant'); window.scrollTo({ top: 0, behavior: 'smooth' }) }} aria-label={t('askDukaanDost')}><Mic size={25} /><span>{t('askDukaanDost')}</span><span className="voice-ping" /></button>
      <MobileNav view={view} t={t} onNavigate={(next) => { setAssistantOpen(false); setView(next) }} />
    </div>
  )
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return <div className={`brand-mark ${compact ? 'compact' : ''}`}><span className="brand-icon"><Store size={compact ? 17 : 21} strokeWidth={2.3} /></span>{!compact && <span><strong>Dukaan<span>Dost</span></strong><small>Your shop, simplified.</small></span>}</div>
}

function NavButton({ item, active, label, onClick }: { item: { icon: LucideIcon; label: string; id: View }; active: boolean; label: string; onClick: () => void }) {
  const Icon = item.icon
  return <button className={`nav-button ${active ? 'active' : ''}`} onClick={onClick}><Icon size={18} /><span>{label}</span>{item.id === 'assistant' && <span className="nav-live-dot" />}</button>
}

function MobileNav({ view, t, onNavigate }: { view: View; t: (key: string) => string; onNavigate: (view: View) => void }) {
  const mobileItems = navItems.filter((item) => ['overview', 'sales', 'inventory', 'expenses'].includes(item.id))
  return <nav className="mobile-nav" aria-label="Mobile navigation">{mobileItems.map((item) => { const Icon = item.icon; return <button key={item.id} className={view === item.id ? 'active' : ''} onClick={() => onNavigate(item.id)}><Icon size={19} /><span>{t(item.label)}</span></button> })}<button className={view === 'assistant' ? 'active voice-tab' : 'voice-tab'} onClick={() => onNavigate('assistant')}><Mic size={19} /><span>{t('voiceAssistant')}</span></button></nav>
}

function PageHeader({ eyebrow, title, subtitle, action }: { eyebrow?: string; title: string; subtitle?: string; action?: ReactNode }) {
  return <div className="page-header"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action && <div className="page-header-action">{action}</div>}</div>
}

function PeriodFilter({ periodKey, setPeriodKey, customStart, customEnd, setCustomStart, setCustomEnd, t }: { periodKey: DateRange['key']; setPeriodKey: (value: DateRange['key']) => void; customStart: string; customEnd: string; setCustomStart: (value: string) => void; setCustomEnd: (value: string) => void; t: (key: string) => string }) {
  return <div className="period-filter"><div className="filter-tabs">{(['today', 'yesterday', '7d', '30d', 'custom'] as const).map((key) => <button key={key} className={periodKey === key ? 'active' : ''} onClick={() => setPeriodKey(key)}>{t(key === '7d' ? 'last7' : key === '30d' ? 'last30' : key)}</button>)}</div>{periodKey === 'custom' && <div className="custom-dates"><label>{t('from')}<input type="date" value={customStart} onChange={(event) => setCustomStart(event.target.value)} /></label><label>{t('to')}<input type="date" value={customEnd} onChange={(event) => setCustomEnd(event.target.value)} /></label></div>}</div>
}

function OverviewView({ workspace, metrics, dates, periodKey, setPeriodKey, customStart, customEnd, setCustomStart, setCustomEnd, t, onQuick }: { workspace: WorkspaceData; metrics: ReturnType<typeof calculateMetrics>; dates: { start: string; end: string }; periodKey: DateRange['key']; setPeriodKey: (value: DateRange['key']) => void; customStart: string; customEnd: string; setCustomStart: (value: string) => void; setCustomEnd: (value: string) => void; t: (key: string) => string; onQuick: (view: View) => void }) {
  const recent = [...workspace.sales.map((item) => ({ type: 'sale' as const, date: item.createdAt, title: item.items.length === 1 ? item.items[0].productName : `${item.items.length} items`, amount: item.total, source: item.source, status: item.status })), ...workspace.expenses.map((item) => ({ type: 'expense' as const, date: item.createdAt, title: item.description, amount: item.amount, source: item.source, status: item.status }))].filter((item) => item.date.slice(0, 10) >= dates.start && item.date.slice(0, 10) <= dates.end).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  return <>
    <PageHeader eyebrow="DAILY LEDGER" title={t('businessSnapshot')} subtitle={`${t('goodMorning')} — here is what is happening in your shop.`} action={<PeriodFilter periodKey={periodKey} setPeriodKey={setPeriodKey} customStart={customStart} customEnd={customEnd} setCustomStart={setCustomStart} setCustomEnd={setCustomEnd} t={t} />} />
    <div className="metric-grid">
      <MetricCard label={t('totalSales')} value={formatCompactMoney(metrics.sales)} icon={TrendingUp} tone="green" meta={periodKey === 'today' ? 'Across completed sales' : `${dates.start} → ${dates.end}`} />
      <MetricCard label={t('totalExpenses')} value={formatCompactMoney(metrics.expenses)} icon={WalletCards} tone="orange" meta="Business expenses only" />
      <MetricCard label={t('grossProfit')} value={metrics.grossProfit === null ? '—' : formatCompactMoney(metrics.grossProfit)} icon={BarChart3} tone="blue" meta={metrics.grossProfit === null ? t('profitUnavailable') : `COGS ${formatMoney(metrics.cogs)}`} unavailable={metrics.grossProfit === null} />
      <MetricCard label={t('inventoryValue')} value={metrics.inventoryValue === null ? '—' : formatCompactMoney(metrics.inventoryValue)} icon={Package} tone="purple" meta="At purchase cost" unavailable={metrics.inventoryValue === null} />
    </div>
    <div className="overview-grid">
      <section className="panel chart-panel"><div className="panel-heading"><div><span className="section-kicker">LAST 7 DAYS</span><h2>{t('salesVsExpenses')}</h2></div><div className="legend"><span><i className="legend-dot sales-dot" />{t('salesLabel')}</span><span><i className="legend-dot expense-dot" />{t('expensesLabel')}</span></div></div><SalesChart workspace={workspace} /></section>
      <section className="panel quick-panel"><div className="panel-heading"><div><span className="section-kicker">MAKE IT SIMPLE</span><h2>{t('quickActions')}</h2></div><Zap size={18} className="panel-icon" /></div><div className="quick-action-list"><QuickAction icon={ShoppingBag} label={t('recordSale')} detail="Cash, UPI or card" onClick={() => onQuick('sales')} /><QuickAction icon={Receipt} label={t('addExpense')} detail="Rent, power, travel" onClick={() => onQuick('expenses')} /><QuickAction icon={Package} label={t('addStock')} detail="Update your shelves" onClick={() => onQuick('inventory')} /><QuickAction icon={Mic} label={t('askDukaanDost')} detail="Say it naturally" onClick={() => onQuick('assistant')} /></div></section>
    </div>
    <div className="overview-grid lower"><section className="panel activity-panel"><div className="panel-heading"><div><span className="section-kicker">JUST NOW</span><h2>{t('recentActivity')}</h2></div><button className="text-button" onClick={() => onQuick('sales')}>{t('viewAll')} <ArrowUpRight size={14} /></button></div>{recent.length ? <div className="activity-list">{recent.map((item, index) => <ActivityRow key={`${item.type}-${item.date}-${index}`} item={item} t={t} />)}</div> : <EmptyState icon={Activity} title={t('noTransactions')} detail={t('emptySalesDetail')} />}</section><section className="panel signals-panel"><div className="panel-heading"><div><span className="section-kicker">AT A GLANCE</span><h2>{t('todaySummary')}</h2></div><Activity size={18} className="panel-icon" /></div><div className="signal-list"><Signal icon={IndianRupee} label={t('transactions')} value={String(metrics.transactionCount)} detail="completed records" /><Signal icon={AlertTriangle} label={t('lowStock')} value={String(metrics.lowStockCount)} detail={metrics.lowStockCount ? 'needs a look today' : 'nothing urgent'} warning={metrics.lowStockCount > 0} /><Signal icon={ClipboardList} label="Net operating profit" value={metrics.netOperatingProfit === null ? '—' : formatCompactMoney(metrics.netOperatingProfit)} detail={metrics.netOperatingProfit === null ? 'add product costs' : 'sales minus COGS & expenses'} /></div></section></div>
    <section className="panel history-panel"><div className="panel-heading"><div><span className="section-kicker">LEDGER</span><h2>{t('transactionHistory')}</h2></div><button className="ghost-button" onClick={() => onQuick('sales')}><ListFilter size={15} /> {t('viewAll')}</button></div><TransactionTable workspace={workspace} t={t} limit={6} /></section>
  </>
}

function MetricCard({ label, value, icon: Icon, tone, meta, unavailable = false }: { label: string; value: string; icon: LucideIcon; tone: string; meta: string; unavailable?: boolean }) {
  return <article className={`metric-card tone-${tone} ${unavailable ? 'unavailable' : ''}`}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={17} /></span></div><strong>{value}</strong><small>{meta}</small></article>
}

function QuickAction({ icon: Icon, label, detail, onClick }: { icon: LucideIcon; label: string; detail: string; onClick: () => void }) {
  return <button className="quick-action" onClick={onClick}><span className="quick-icon"><Icon size={18} /></span><span><strong>{label}</strong><small>{detail}</small></span><ArrowUpRight size={15} /></button>
}

function SalesChart({ workspace }: { workspace: WorkspaceData }) {
  const points = Array.from({ length: 7 }, (_, index) => { const date = new Date(); date.setDate(date.getDate() - (6 - index)); const key = date.toISOString().slice(0, 10); return { key, label: new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(date).slice(0, 2), sales: workspace.sales.filter((sale) => sale.status === 'completed' && sale.saleDate === key).reduce((sum, sale) => sum + sale.total, 0), expenses: workspace.expenses.filter((expense) => expense.status === 'completed' && expense.expenseDate === key).reduce((sum, expense) => sum + expense.amount, 0) } })
  const max = Math.max(...points.flatMap((point) => [point.sales, point.expenses]), 100)
  const makePath = (key: 'sales' | 'expenses') => points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${index * 16.66}% ${100 - (point[key] / max) * 82 - 8}%`).join(' ')
  return <div className="chart-wrap"><div className="chart-y-labels"><span>{formatCompactMoney(max)}</span><span>{formatCompactMoney(max / 2)}</span><span>₹0</span></div><div className="chart-area"><div className="chart-grid-lines"><i /><i /><i /><i /></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" className="chart-svg" aria-label="Sales and expenses over the last seven days"><path d={makePath('sales')} className="chart-line chart-sales" /><path d={makePath('expenses')} className="chart-line chart-expenses" />{points.map((point, index) => <g key={point.key}><circle cx={`${index * 16.66}%`} cy={`${100 - (point.sales / max) * 82 - 8}%`} r="1.4" className="chart-point sales-point" /><circle cx={`${index * 16.66}%`} cy={`${100 - (point.expenses / max) * 82 - 8}%`} r="1.4" className="chart-point expense-point" /></g>)}</svg><div className="chart-labels">{points.map((point) => <span key={point.key}>{point.label}</span>)}</div></div></div>
}

function ActivityRow({ item, t }: { item: { type: 'sale' | 'expense'; date: string; title: string; amount: number; source: string; status: string }; t: (key: string) => string }) {
  return <div className="activity-row"><span className={`activity-icon ${item.type}`}><>{item.type === 'sale' ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}</></span><span className="activity-main"><strong>{item.title}</strong><small>{formatDateTime(item.date)} · {item.source === 'voice' ? t('voice') : t('manual')}</small></span><span className={`activity-amount ${item.type}`}>{item.type === 'sale' ? '+' : '−'}{formatMoney(item.amount)}</span><span className="status-pill">{item.status === 'completed' ? t('completed') : t('voided')}</span></div>
}

function Signal({ icon: Icon, label, value, detail, warning = false }: { icon: LucideIcon; label: string; value: string; detail: string; warning?: boolean }) {
  return <div className={`signal ${warning ? 'warning' : ''}`}><span className="signal-icon"><Icon size={16} /></span><span><strong>{label}</strong><small>{detail}</small></span><b>{value}</b></div>
}

function EmptyState({ icon: Icon, title, detail, action }: { icon: LucideIcon; title: string; detail: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={22} /></span><strong>{title}</strong><p>{detail}</p>{action}</div>
}

function SalesView({ workspace, t, onSave, onVoid }: { workspace: WorkspaceData; t: (key: string) => string; onSave: (input: Parameters<typeof createSale>[1]) => boolean; onVoid: (id: string) => void }) {
  const [saleMode, setSaleMode] = useState<'itemized' | 'quick'>('itemized')
  const [items, setItems] = useState<SaleItem[]>([emptyItem()])
  const [discount, setDiscount] = useState('0')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [quickAmount, setQuickAmount] = useState('')
  const [search, setSearch] = useState('')
  const activeProducts = workspace.products.filter((product) => !product.archived)
  const filtered = workspace.sales.filter((sale) => `${sale.items.map((item) => item.productName).join(' ')} ${sale.total}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const updateItem = (index: number, patch: Partial<SaleItem>) => setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch, lineTotal: Math.max(0, (patch.quantity ?? item.quantity) * (patch.unitPrice ?? item.unitPrice)) } : item))
  const chooseProduct = (index: number, productId: string) => { const product = activeProducts.find((candidate) => candidate.id === productId); if (product) setItems((current) => current.map((item, itemIndex) => itemIndex === index ? seededProductSaleItem(product) : item)) }
  const submit = (event: FormEvent) => { event.preventDefault(); const inputItems = saleMode === 'quick' ? [{ productId: null, productName: 'Quick counter sale', quantity: 1, unitPrice: Number(quickAmount), unitCost: null, lineTotal: Number(quickAmount) }] : items; if (onSave({ items: inputItems, discount: Number(discount) || 0, paymentMethod, source: 'manual' })) { setItems([emptyItem()]); setDiscount('0'); setQuickAmount('') } }
  const total = saleMode === 'quick' ? Number(quickAmount) || 0 : Math.max(0, items.reduce((sum, item) => sum + item.lineTotal, 0) - (Number(discount) || 0))
  return <>
    <PageHeader eyebrow="RECORD KEEPING" title={t('sales')} subtitle="Capture every sale once. Itemized stock stays accurate; quick sales stay quick." action={<button className="primary-button" onClick={() => document.getElementById('new-sale-form')?.scrollIntoView({ behavior: 'smooth' })}><Plus size={17} /> {t('newSale')}</button>} />
    <div className="form-and-side"><form id="new-sale-form" className="panel form-panel" onSubmit={submit}><div className="panel-heading"><div><span className="section-kicker">NEW ENTRY</span><h2>{t('newSale')}</h2></div><div className="mode-switch"><button type="button" className={saleMode === 'itemized' ? 'active' : ''} onClick={() => setSaleMode('itemized')}>{t('itemized')}</button><button type="button" className={saleMode === 'quick' ? 'active' : ''} onClick={() => setSaleMode('quick')}>{t('unitemized')}</button></div></div>{saleMode === 'itemized' ? <div className="sale-lines">{items.map((item, index) => <div className="sale-line" key={index}><div className="field grow"><label>{t('product')} <span className="required">*</span></label><select value={item.productId ?? ''} onChange={(event) => chooseProduct(index, event.target.value)}><option value="">Choose product</option>{activeProducts.map((product) => <option key={product.id} value={product.id}>{product.name} · {formatMoney(product.sellingPrice)}</option>)}</select>{!activeProducts.length && <small className="field-hint">Add a product in Inventory first, or use a quick sale.</small>}</div><div className="field small-field"><label>{t('quantity')}</label><input type="number" min="0.01" step="0.01" value={item.quantity} onChange={(event) => updateItem(index, { quantity: Number(event.target.value) })} /></div><div className="field small-field"><label>{t('price')}</label><input type="number" min="0" step="0.01" value={item.unitPrice} onChange={(event) => updateItem(index, { unitPrice: Number(event.target.value) })} /></div><div className="line-total"><span>Total</span><strong>{formatMoney(item.lineTotal)}</strong></div>{items.length > 1 && <button type="button" className="remove-line" onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label="Remove item"><Trash2 size={16} /></button>}</div>)}<button type="button" className="add-line" onClick={() => setItems((current) => [...current, emptyItem()])}><Plus size={15} /> {t('addItem')}</button></div> : <div className="quick-sale-card"><span className="quick-sale-icon"><Zap size={20} /></span><div><strong>Fast, unitemized sale</strong><p>Use this when you know the total but not the product or quantity. Inventory will not change.</p></div><div className="field amount-field"><label>{t('amount')} <span className="required">*</span></label><div className="currency-input"><span>₹</span><input autoFocus type="number" min="0.01" step="0.01" value={quickAmount} onChange={(event) => setQuickAmount(event.target.value)} placeholder="0.00" /></div></div></div>}
      <div className="form-row"><div className="field"><label>{t('discount')}</label><div className="currency-input"><span>₹</span><input type="number" min="0" step="0.01" value={discount} onChange={(event) => setDiscount(event.target.value)} /></div></div><div className="field"><label>{t('paymentMethod')}</label><div className="payment-options">{(['cash', 'upi', 'card', 'other'] as PaymentMethod[]).map((method) => <button key={method} type="button" className={paymentMethod === method ? 'active' : ''} onClick={() => setPaymentMethod(method)}>{method === 'cash' ? <IndianRupee size={14} /> : method === 'upi' ? <Zap size={14} /> : method === 'card' ? <CreditCard size={14} /> : <WalletCards size={14} />}{t(method)}</button>)}</div></div></div><div className="form-total"><span>Sale total</span><strong>{formatMoney(total)}</strong></div><button className="primary-button full-button" type="submit"><Check size={17} /> {t('saveSale')}</button></form><div className="side-stack"><section className="panel tip-card"><span className="tip-icon"><Mic size={19} /></span><span className="section-kicker">TRY VOICE</span><h3>“Record a sale of 300 rupees.”</h3><p>DukaanDost will show you a preview before anything is saved.</p></section><section className="panel low-stock-card"><div className="panel-heading"><h2>{t('lowStock')}</h2><AlertTriangle size={17} className="warning-icon" /></div>{workspace.products.filter((product) => !product.archived && product.stock <= product.minimumStock).slice(0, 4).map((product) => <div className="low-stock-row" key={product.id}><span>{product.name}</span><strong>{product.stock} left</strong></div>)}{!workspace.products.some((product) => !product.archived && product.stock <= product.minimumStock) && <p className="muted-copy">Everything is comfortably stocked.</p>}</section></div></div>
    <section className="panel history-panel"><div className="panel-heading"><div><span className="section-kicker">LEDGER</span><h2>{t('transactionHistory')}</h2></div><div className="search-box"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchSales')} /></div></div><TransactionTable workspace={{ ...workspace, expenses: [] }} t={t} onVoidSale={onVoid} /></section>
  </>
}

function InventoryView({ workspace, t, onSaveProduct, onStock, onArchive }: { workspace: WorkspaceData; t: (key: string) => string; onSaveProduct: (input: Parameters<typeof upsertProduct>[1]) => boolean; onStock: (input: Parameters<typeof addStock>[1]) => boolean; onArchive: (id: string) => void }) {
  const blank: Omit<Product, 'createdAt' | 'updatedAt'> = { id: '', name: '', category: '', sku: '', purchaseCost: null, sellingPrice: 0, stock: 0, minimumStock: 0, archived: false }
  const [productForm, setProductForm] = useState(blank)
  const [showProductForm, setShowProductForm] = useState(false)
  const [stockForm, setStockForm] = useState({ productId: '', quantity: '', reason: '' })
  const [search, setSearch] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const visible = workspace.products.filter((product) => !product.archived && productMatches(product, search) && (!lowOnly || product.stock <= product.minimumStock))
  const submitProduct = (event: FormEvent) => { event.preventDefault(); if (onSaveProduct(productForm)) { setProductForm(blank); setShowProductForm(false) } }
  const submitStock = (event: FormEvent) => { event.preventDefault(); if (onStock({ productId: stockForm.productId, quantity: Number(stockForm.quantity), reason: stockForm.reason, source: 'manual' })) setStockForm({ productId: '', quantity: '', reason: '' }) }
  return <>
    <PageHeader eyebrow="SHELF CONTROL" title={t('inventory')} subtitle="Know what is on the shelf, what is running low, and what each sale costs you." action={<button className="primary-button" onClick={() => { setProductForm(blank); setShowProductForm(true) }}><Plus size={17} /> {t('addProduct')}</button>} />
    <div className="inventory-top-grid"><section className="panel stock-action-panel"><div className="panel-heading"><div><span className="section-kicker">STOCK MOVEMENT</span><h2>{t('stockPurchase')}</h2></div><Truck size={18} className="panel-icon" /></div><form onSubmit={submitStock}><div className="form-row"><div className="field grow"><label>{t('product')}</label><select required value={stockForm.productId} onChange={(event) => setStockForm({ ...stockForm, productId: event.target.value })}><option value="">Choose product</option>{workspace.products.filter((product) => !product.archived).map((product) => <option key={product.id} value={product.id}>{product.name} · {product.stock} in stock</option>)}</select></div><div className="field small-field"><label>{t('addQuantity')}</label><input required type="number" step="0.01" value={stockForm.quantity} onChange={(event) => setStockForm({ ...stockForm, quantity: event.target.value })} placeholder="+10" /></div></div><div className="field"><label>{t('reason')}</label><input value={stockForm.reason} onChange={(event) => setStockForm({ ...stockForm, reason: event.target.value })} placeholder="Wholesale purchase, damaged, count correction…" /></div><button className="secondary-button" type="submit"><Plus size={16} /> {t('saveStock')}</button></form></section><section className="panel inventory-summary-panel"><div className="summary-stat"><span className="summary-icon green"><Package size={18} /></span><span><small>Products tracked</small><strong>{workspace.products.filter((product) => !product.archived).length}</strong></span></div><div className="summary-stat"><span className="summary-icon orange"><AlertTriangle size={18} /></span><span><small>Needs attention</small><strong>{workspace.products.filter((product) => !product.archived && product.stock <= product.minimumStock).length}</strong></span></div><div className="summary-stat"><span className="summary-icon blue"><IndianRupee size={18} /></span><span><small>Units on hand</small><strong>{workspace.products.reduce((sum, product) => sum + (product.archived ? 0 : product.stock), 0)}</strong></span></div></section></div>
    {showProductForm && <section className="panel inline-form-panel"><div className="panel-heading"><div><span className="section-kicker">PRODUCT DETAILS</span><h2>{productForm.id ? t('editProduct') : t('addProduct')}</h2></div><button className="icon-button" onClick={() => setShowProductForm(false)}><X size={18} /></button></div><form onSubmit={submitProduct}><div className="form-grid"><div className="field wide"><label>{t('product')} <span className="required">*</span></label><input required value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} placeholder="e.g. Tata Tea 250g" /></div><div className="field"><label>{t('categoryOptional')}</label><input value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })} placeholder="Groceries" /></div><div className="field"><label>{t('sku')}</label><input value={productForm.sku} onChange={(event) => setProductForm({ ...productForm, sku: event.target.value })} placeholder="Optional" /></div><div className="field"><label>{t('purchaseCost')}</label><div className="currency-input"><span>₹</span><input type="number" min="0" step="0.01" value={productForm.purchaseCost ?? ''} onChange={(event) => setProductForm({ ...productForm, purchaseCost: event.target.value === '' ? null : Number(event.target.value) })} placeholder="Optional" /></div></div><div className="field"><label>{t('sellingPrice')} <span className="required">*</span></label><div className="currency-input"><span>₹</span><input required type="number" min="0" step="0.01" value={productForm.sellingPrice} onChange={(event) => setProductForm({ ...productForm, sellingPrice: Number(event.target.value) })} /></div></div><div className="field"><label>{t('stock')}</label><input type="number" min="0" step="0.01" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: Number(event.target.value) })} /></div><div className="field"><label>{t('minimumStock')}</label><input type="number" min="0" step="0.01" value={productForm.minimumStock} onChange={(event) => setProductForm({ ...productForm, minimumStock: Number(event.target.value) })} /></div></div><button className="primary-button" type="submit"><Check size={16} /> {t('saveProduct')}</button></form></section>}
    <section className="panel history-panel"><div className="panel-heading"><div><span className="section-kicker">CATALOGUE</span><h2>{t('product')}s</h2></div><div className="table-tools"><div className="search-box"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchProducts')} /></div><button className={`filter-toggle ${lowOnly ? 'active' : ''}`} onClick={() => setLowOnly(!lowOnly)}><Filter size={15} /> {t('lowStockOnly')}</button></div></div>{visible.length ? <div className="product-table"><div className="product-table-head"><span>Product</span><span>Category / SKU</span><span>Price</span><span>Stock</span><span> </span></div>{visible.map((product) => <div className="product-row" key={product.id}><span className="product-name-cell"><span className="product-avatar"><Package size={16} /></span><span><strong>{product.name}</strong><small>{product.purchaseCost === null ? 'Cost not set' : `Cost ${formatMoney(product.purchaseCost)}`}</small></span></span><span><strong>{product.category}</strong><small>{product.sku || 'No SKU'}</small></span><span><strong>{formatMoney(product.sellingPrice)}</strong><small>selling price</small></span><span><strong className={product.stock <= product.minimumStock ? 'stock-warning' : ''}>{product.stock}</strong><small>min {product.minimumStock}</small></span><span className="product-actions"><button className="icon-button small" onClick={() => { setProductForm({ id: product.id, name: product.name, category: product.category, sku: product.sku, purchaseCost: product.purchaseCost, sellingPrice: product.sellingPrice, stock: product.stock, minimumStock: product.minimumStock, archived: product.archived }); setShowProductForm(true) }} aria-label={`Edit ${product.name}`}><Pencil size={15} /></button><button className="icon-button small archive-button" onClick={() => onArchive(product.id)} aria-label={`Archive ${product.name}`}><Trash2 size={15} /></button></span></div>)}</div> : <EmptyState icon={Package} title={t('emptyProducts')} detail={t('emptyProductsDetail')} action={<button className="secondary-button" onClick={() => setShowProductForm(true)}><Plus size={15} /> {t('addProduct')}</button>} />}</section>
  </>
}

function ExpensesView({ workspace, t, onSave, onVoid }: { workspace: WorkspaceData; t: (key: string) => string; onSave: (input: Parameters<typeof createExpense>[1]) => boolean; onVoid: (id: string) => void }) {
  const [form, setForm] = useState({ amount: '', category: 'electricity' as ExpenseCategory | string, description: '', expenseDate: today(), receiptReference: '' })
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const visible = workspace.expenses.filter((expense) => expense.description.toLowerCase().includes(search.toLowerCase()) && (categoryFilter === 'all' || expense.category === categoryFilter)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const submit = (event: FormEvent) => { event.preventDefault(); if (onSave({ ...form, amount: Number(form.amount), source: 'manual' })) setForm({ amount: '', category: 'electricity', description: '', expenseDate: today(), receiptReference: '' }) }
  return <>
    <PageHeader eyebrow="OUTGOINGS" title={t('expenses')} subtitle="Keep business costs visible, categorized, and easy to review." action={<button className="primary-button" onClick={() => document.getElementById('new-expense-form')?.scrollIntoView({ behavior: 'smooth' })}><Plus size={17} /> {t('newExpense')}</button>} />
    <div className="form-and-side"><form id="new-expense-form" className="panel form-panel" onSubmit={submit}><div className="panel-heading"><div><span className="section-kicker">NEW ENTRY</span><h2>{t('newExpense')}</h2></div><Receipt size={18} className="panel-icon" /></div><div className="form-grid"><div className="field"><label>{t('amount')} <span className="required">*</span></label><div className="currency-input"><span>₹</span><input required min="0.01" type="number" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" /></div></div><div className="field"><label>{t('category')}</label><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categoryKeys.map((item) => <option key={item.value} value={item.value}>{t(item.label)}</option>)}</select></div><div className="field wide"><label>{t('description')} <span className="required">*</span></label><input required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="e.g. Shop electricity bill" /></div><div className="field"><label>{t('date')}</label><input type="date" value={form.expenseDate} onChange={(event) => setForm({ ...form, expenseDate: event.target.value })} /></div><div className="field"><label>{t('receiptReference')}</label><input value={form.receiptReference} onChange={(event) => setForm({ ...form, receiptReference: event.target.value })} placeholder="Optional" /></div></div><button className="primary-button full-button" type="submit"><Check size={17} /> {t('saveExpense')}</button></form><div className="side-stack"><section className="panel tip-card expense-tip"><span className="tip-icon"><WalletCards size={19} /></span><span className="section-kicker">PLAIN BOOKKEEPING</span><h3>Business costs, without the jargon.</h3><p>Payment methods are recorded for your notes only. DukaanDost never processes a payment.</p></section><section className="panel category-card"><div className="panel-heading"><h2>Spend by category</h2><BarChart3 size={17} className="panel-icon" /></div>{categoryKeys.slice(0, 5).map((category) => { const total = workspace.expenses.filter((expense) => expense.status === 'completed' && expense.category === category.value).reduce((sum, expense) => sum + expense.amount, 0); return <div className="category-meter" key={category.value}><span>{t(category.label)}</span><strong>{formatMoney(total)}</strong><i><b style={{ width: `${Math.min(100, total / Math.max(1, workspace.expenses.reduce((sum, expense) => sum + expense.amount, 0)) * 100)}%` }} /></i></div> })}</section></div></div>
    <section className="panel history-panel"><div className="panel-heading"><div><span className="section-kicker">LEDGER</span><h2>{t('transactionHistory')}</h2></div><div className="table-tools"><div className="search-box"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchTransactions')} /></div><select className="compact-select" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">{t('all')}</option>{categoryKeys.map((item) => <option key={item.value} value={item.value}>{t(item.label)}</option>)}</select></div></div>{visible.length ? <div className="expense-table">{visible.map((expense) => <div className={`expense-row ${expense.status === 'voided' ? 'is-voided' : ''}`} key={expense.id}><span className="activity-icon expense"><ArrowDownRight size={17} /></span><span className="activity-main"><strong>{expense.description}</strong><small>{formatDateTime(expense.createdAt)} · {t(expense.category === 'other' ? 'otherCategory' : expense.category)} · {expense.source === 'voice' ? t('voice') : t('manual')}</small></span><span className="receipt-ref">{expense.receiptReference || '—'}</span><span className="activity-amount expense">−{formatMoney(expense.amount)}</span><span>{expense.status === 'completed' ? <button className="table-action" onClick={() => onVoid(expense.id)}>{t('void')}</button> : <span className="status-pill muted">{t('voided')}</span>}</span></div>)}</div> : <EmptyState icon={Receipt} title={t('emptyExpenses')} detail={t('emptyExpensesDetail')} />}</section>
  </>
}

function TransactionTable({ workspace, t, limit, onVoidSale }: { workspace: WorkspaceData; t: (key: string) => string; limit?: number; onVoidSale?: (id: string) => void }) {
  const rows = [...workspace.sales.filter((sale) => sale.status === 'completed').map((sale) => ({ id: sale.id, kind: 'sale' as const, date: sale.createdAt, description: sale.items.map((item) => item.productName).join(', '), amount: sale.total, method: sale.paymentMethod, source: sale.source, status: sale.status })), ...workspace.expenses.filter((expense) => expense.status === 'completed').map((expense) => ({ id: expense.id, kind: 'expense' as const, date: expense.createdAt, description: expense.description, amount: expense.amount, method: null, source: expense.source, status: expense.status }))].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit ?? 100)
  if (!rows.length) return <EmptyState icon={ClipboardList} title={t('noMatchingRecords')} detail={t('emptySalesDetail')} />
  return <div className="transaction-table"><div className="transaction-head"><span>Date</span><span>Type / description</span><span>Amount</span><span>Source</span><span>Status</span></div>{rows.map((row) => <div className="transaction-row" key={row.id}><span className="date-cell">{formatDateTime(row.date)}</span><span className="transaction-desc"><span className={`type-mark ${row.kind}`} >{row.kind === 'sale' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}</span><span><strong>{row.description}</strong><small>{row.kind === 'sale' && row.method ? `${t(row.method)} · ` : ''}{row.kind === 'sale' ? t('sale') : t('expense')}</small></span></span><strong className={row.kind === 'sale' ? 'amount-positive' : 'amount-negative'}>{row.kind === 'sale' ? '+' : '−'}{formatMoney(row.amount)}</strong><span className="source-tag">{row.source === 'voice' ? <Mic size={12} /> : <Edit3 size={12} />}{row.source === 'voice' ? t('voice') : t('manual')}</span><span className="row-status"><span className="status-pill">{t('completed')}</span>{row.kind === 'sale' && onVoidSale && <button className="table-action" onClick={() => onVoidSale(row.id)}>{t('void')}</button>}</span></div>)}</div>
}

function AssistantView({ workspace, language, voiceConsent, t, onSale, onExpense, onStock, onNavigate }: { workspace: WorkspaceData; language: LanguageCode; voiceConsent: boolean; t: (key: string) => string; onSale: (input: Parameters<typeof createSale>[1]) => boolean; onExpense: (input: Parameters<typeof createExpense>[1]) => boolean; onStock: (input: Parameters<typeof addStock>[1]) => boolean; onNavigate: (view: View) => void }) {
  const [text, setText] = useState('')
  const [parsed, setParsed] = useState<ParsedVoiceCommand | null>(null)
  const [listening, setListening] = useState(false)
  const [speechError, setSpeechError] = useState('')
  const [result, setResult] = useState('')
  const recognitionRef = useRef<ReturnType<typeof createSpeechRecognition> | null>(null)
  const speechAvailable = browserSpeechSupported()
  const selectedLanguage = languages.find((item) => item.code === language)?.speech ?? 'en-IN'

  useEffect(() => () => { recognitionRef.current?.stop() }, [])
  const understand = () => { if (!text.trim()) return; setResult(''); setParsed(parseCommand(text)) }
  const startListening = () => { setSpeechError(''); if (!voiceConsent) { setSpeechError('consent'); return } if (!speechAvailable) { setSpeechError('unsupported'); return } const recognition = createSpeechRecognition(selectedLanguage, (transcript) => { setText(transcript); setParsed(parseCommand(transcript)); setListening(false) }, (message) => { setSpeechError(message); setListening(false) }, () => setListening(false)); if (!recognition) { setSpeechError('unsupported'); return } recognitionRef.current = recognition; setListening(true); try { recognition.start() } catch { setListening(false); setSpeechError('busy') } }
  const stopListening = () => { recognitionRef.current?.stop(); setListening(false) }
  const queryResult = (command: ParsedVoiceCommand) => {
    if (command.intent === 'check_sales') { const total = workspace.sales.filter((sale) => sale.status === 'completed' && sale.saleDate === today()).reduce((sum, sale) => sum + sale.total, 0); return `Today’s sales are ${formatMoney(total)} across ${workspace.sales.filter((sale) => sale.status === 'completed' && sale.saleDate === today()).length} completed sales.` }
    if (command.intent === 'check_expenses') { const total = workspace.expenses.filter((expense) => expense.status === 'completed' && expense.expenseDate === today()).reduce((sum, expense) => sum + expense.amount, 0); return `Today’s expenses are ${formatMoney(total)}.` }
    if (command.intent === 'check_stock') { const low = workspace.products.filter((product) => !product.archived && product.stock <= product.minimumStock); return low.length ? `${low.length} products are low: ${low.map((product) => `${product.name} (${product.stock} left)`).join(', ')}.` : 'Nothing is running low right now.' }
    if (command.intent === 'search_product') { const found = workspace.products.filter((product) => productMatches(product, command.productName)); return found.length ? `I found ${found.map((product) => `${product.name}, ${product.stock} in stock`).join('; ')}.` : 'I could not find a matching product.' }
    if (command.intent === 'daily_summary') { const sales = workspace.sales.filter((sale) => sale.status === 'completed' && sale.saleDate === today()).reduce((sum, sale) => sum + sale.total, 0); const expenses = workspace.expenses.filter((expense) => expense.status === 'completed' && expense.expenseDate === today()).reduce((sum, expense) => sum + expense.amount, 0); return `Today: ${formatMoney(sales)} sales, ${formatMoney(expenses)} expenses, and ${workspace.products.filter((product) => product.stock <= product.minimumStock).length} low-stock products.` }
    return ''
  }
  const confirm = () => {
    if (!parsed || parsed.missing.length) return
    if (['check_sales', 'check_expenses', 'check_stock', 'search_product', 'daily_summary'].includes(parsed.intent)) { setResult(queryResult(parsed)); return }
    if (parsed.intent === 'add_expense') { const saved = onExpense({ amount: parsed.amount ?? 0, category: parsed.category, description: text, expenseDate: parsed.date, receiptReference: '', source: 'voice' }); if (saved) { setResult('Expense saved.'); setParsed(null) } return }
    if (parsed.intent === 'add_inventory') { const match = workspace.products.find((product) => productMatches(product, parsed.productName)); if (!match) { setResult('I need an existing product to add stock to. Add it in Inventory first.'); return } const saved = onStock({ productId: match.id, quantity: parsed.quantity ?? 0, reason: 'Voice stock update', source: 'voice' }); if (saved) { setResult(`Added ${parsed.quantity} to ${match.name}.`); setParsed(null) } return }
    if (parsed.intent === 'add_sale') { const match = workspace.products.find((product) => productMatches(product, parsed.productName)); const item = match && parsed.quantity ? { ...seededProductSaleItem(match), quantity: parsed.quantity, lineTotal: parsed.quantity * match.sellingPrice } : { productId: null, productName: 'Quick counter sale', quantity: 1, unitPrice: parsed.amount ?? 0, unitCost: null, lineTotal: parsed.amount ?? 0 }; const saved = onSale({ items: [item], discount: 0, paymentMethod: parsed.paymentMethod ?? 'cash', source: 'voice' }); if (saved) { setResult('Sale saved.'); setParsed(null) } }
  }
  return <>
    <PageHeader eyebrow="YOUR SPOKEN LEDGER" title={t('askDukaanDost')} subtitle={t('sayWhatHappened')} action={<div className="speech-status"><span className={`status-dot ${speechAvailable ? 'on' : 'off'}`} /> {speechAvailable ? 'Browser voice ready' : 'Text fallback ready'}</div>} />
    <div className="assistant-layout"><section className="assistant-hero panel"><div className="assistant-orbit"><div className={`mic-orbit ${listening ? 'listening' : ''}`}><div className="mic-core">{listening ? <MicOff size={35} /> : <Mic size={35} />}</div></div></div><span className="section-kicker">{listening ? t('listening') : t('tapToSpeak')}</span><h2>{listening ? 'I’m listening for your next step.' : 'Tell me what happened at the counter.'}</h2><p>Use natural words in {languages.find((item) => item.code === language)?.native}. You will always see a preview before a sale, expense, or stock change is saved.</p><button className={`listen-button ${listening ? 'stop' : ''}`} onClick={listening ? stopListening : startListening}>{listening ? <><MicOff size={18} /> {t('stopListening')}</> : <><Mic size={18} /> {t('tapToSpeak')}</>}</button>{speechError === 'unsupported' && <div className="assistant-alert"><AlertTriangle size={15} /> {t('speechUnavailable')}</div>}{speechError === 'permission' && <div className="assistant-alert"><AlertTriangle size={15} /> {t('permissionDenied')}</div>}</section><section className="panel command-panel"><div className="panel-heading"><div><span className="section-kicker">TEXT FALLBACK</span><h2>{t('typeCommand')}</h2></div><BookOpen size={18} className="panel-icon" /></div><textarea value={text} onChange={(event) => { setText(event.target.value); setParsed(null); setResult('') }} placeholder={t('commandExample')} rows={4} /><div className="command-actions"><span className="command-hint"><Sparkles size={14} /> Sale, expense, stock, questions</span><button className="primary-button" onClick={understand}><Zap size={16} /> {t('processCommand')}</button></div><div className="example-chips"><button onClick={() => { setText('Record a sale of 300 rupees'); setParsed(null) }}>Record a sale of 300 rupees</button><button onClick={() => { setText('Record 150 rupees electricity expense'); setParsed(null) }}>₹150 electricity expense</button><button onClick={() => { setText('Show products running low'); setParsed(null) }}>Show products running low</button></div></section></div>
    {parsed && <section className="panel command-result"><div className="panel-heading"><div><span className="section-kicker">{parsed.missing.length ? 'NEEDS ONE MORE DETAIL' : 'READY TO REVIEW'}</span><h2>{parsed.missing.length ? t('missingDetails') : t('commandPreview')}</h2></div><span className="confidence-chip">{Math.round(parsed.confidence * 100)}% match</span></div><div className="preview-card"><div className="preview-intent"><span className="preview-icon"><Sparkles size={18} /></span><span><small>{t('intent')}</small><strong>{intentLabel(parsed.intent, t)}</strong></span></div><p>{parsed.explanation}</p>{parsed.missing.length ? <div className="missing-list">{parsed.missing.map((item) => <span key={item}><AlertTriangle size={13} /> Need {item}</span>)}</div> : <div className="extracted-grid">{parsed.amount !== null && <span><small>{t('amount')}</small><strong>{formatMoney(parsed.amount)}</strong></span>}{parsed.quantity !== null && <span><small>{t('quantity')}</small><strong>{parsed.quantity}</strong></span>}{parsed.productName && <span><small>{t('product')}</small><strong>{parsed.productName}</strong></span>}{parsed.paymentMethod && <span><small>{t('paymentMethod')}</small><strong>{t(parsed.paymentMethod)}</strong></span>}</div>}</div>{parsed.missing.length === 0 && <div className="preview-actions"><button className="ghost-button" onClick={() => { setParsed(null); setResult('') }}><X size={16} /> {t('cancel')}</button><button className="primary-button" onClick={confirm}><Check size={16} /> {['check_sales', 'check_expenses', 'check_stock', 'search_product', 'daily_summary'].includes(parsed.intent) ? 'Show me' : t('confirmAction')}</button></div>}</section>}
    {result && <section className="result-banner"><span><Check size={16} /></span><p>{result}</p><button onClick={() => { setResult(''); onNavigate('overview') }}>{t('overview')}</button></section>}
    <section className="assistant-intents"><div><span className="section-kicker">WHAT I CAN DO</span><h2>One sentence is enough.</h2></div><div className="intent-grid"><IntentCard icon={ShoppingBag} label={t('recordSale')} text="“I sold two packets of biscuits.”" /><IntentCard icon={Receipt} label={t('addExpense')} text="“₹200 petrol expense today.”" /><IntentCard icon={Package} label={t('addStock')} text="“Add 10 rice packets to stock.”" /><IntentCard icon={BarChart3} label={t('dailySummary')} text="“How was business today?”" /></div></section>
  </>
}

function intentLabel(intent: ParsedVoiceCommand['intent'], t: (key: string) => string) {
  const labels: Record<ParsedVoiceCommand['intent'], string> = { add_sale: t('recordSale'), add_expense: t('addExpense'), add_inventory: t('addStock'), check_sales: t('checkSales'), check_expenses: t('checkExpenses'), check_stock: t('checkStock'), search_product: t('searchProduct'), daily_summary: t('dailySummary'), unknown: 'Not sure yet' }
  return labels[intent]
}

function IntentCard({ icon: Icon, label, text }: { icon: LucideIcon; label: string; text: string }) {
  return <div className="intent-card"><span className="intent-icon"><Icon size={17} /></span><strong>{label}</strong><p>{text}</p></div>
}

function SettingsView({ mode, language, t, onLanguage, voiceConsent, onVoiceConsent, onReset, onSwitchMode }: { mode: DataMode; language: LanguageCode; t: (key: string) => string; onLanguage: (language: LanguageCode) => void; voiceConsent: boolean; onVoiceConsent: (value: boolean) => void; onReset: () => void; onSwitchMode: (mode: DataMode) => void }) {
  return <>
    <PageHeader eyebrow="CONTROL CENTRE" title={t('settingsTitle')} subtitle={t('simpleWords')} />
    <div className="settings-layout"><div className="settings-main"><section className="panel settings-card"><div className="settings-heading"><span className="settings-icon"><Globe2 size={18} /></span><div><h2>{t('language')}</h2><p>{t('chooseLanguage')}</p></div></div><div className="language-grid">{languages.map((item) => <button key={item.code} className={language === item.code ? 'active' : ''} onClick={() => onLanguage(item.code)}><strong>{item.native}</strong><small>{item.english}</small>{language === item.code && <Check size={15} />}</button>)}</div></section><section className="panel settings-card"><div className="settings-heading"><span className="settings-icon orange"><Mic size={18} /></span><div><h2>{t('voiceConsent')}</h2><p>{t('voiceConsentDetail')}</p></div><button className={`toggle ${voiceConsent ? 'on' : ''}`} onClick={() => onVoiceConsent(!voiceConsent)} aria-pressed={voiceConsent}><span /></button></div><div className="privacy-note"><ShieldIcon /><p>{t('privacyCopy')}</p></div></section><section className="panel settings-card danger-card"><div className="settings-heading"><span className="settings-icon red"><RotateCcw size={18} /></span><div><h2>{t('dataControls')}</h2><p>{mode === 'demo' ? 'Reset the sample business workspace to its starting point.' : 'Delete the records saved in this browser for your workspace.'}</p></div></div><div className="data-actions"><button className="secondary-button" onClick={() => onSwitchMode(mode === 'demo' ? 'mine' : 'demo')}>{mode === 'demo' ? t('switchToMine') : t('switchToDemo')}</button><button className="danger-button" onClick={onReset}><Trash2 size={15} /> {mode === 'demo' ? t('resetDemo') : t('resetMyData')}</button></div></section></div><aside className="settings-aside"><div className="privacy-card"><span className="privacy-seal"><ShieldIcon /></span><span className="section-kicker">PRIVACY BY DESIGN</span><h3>{t('youAreSafe')}</h3><p>{t('privacyCopy')}</p><div className="privacy-points"><span><Check size={14} /> No raw voice recordings</span><span><Check size={14} /> No payment credentials</span><span><Check size={14} /> No ad tracking</span></div></div><div className="panel about-card"><span className="section-kicker">DUKAANDOST</span><h3>Built for the counter, not the conference room.</h3><p>Round 2 local-first edition · v1.0</p><a href="/README.md" onClick={(event) => event.preventDefault()}>Read the setup notes <ArrowUpRight size={13} /></a></div></aside></div>
  </>
}

function ShieldIcon() { return <span className="shield-icon"><Check size={16} /></span> }

export default App
