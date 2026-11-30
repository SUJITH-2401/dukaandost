import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  CreditCard,
  Database,
  Download,
  Edit3,
  Filter,
  Globe2,
  IndianRupee,
  LayoutDashboard,
  ListFilter,
  Mic,
  MicOff,
  Package,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  Truck,
  Users,
  WalletCards,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { AssistantView } from './components/AssistantView'
import { CustomersView } from './components/CustomersView'
import { languages, makeTranslator } from './lib/i18n'
import { generateBusinessInsights } from './lib/insights'
import { localizeProductName } from './lib/productDisplay'
import {
  addStock,
  archiveProduct,
  calculateMetrics,
  createExpense,
  createSale,
  exportLedgerCsv,
  exportWorkspaceJson,
  formatCompactMoney,
  formatDateTime,
  formatMoney,
  getDates,
  getLanguage,
  getMode,
  getVoiceAutoSpeak,
  getVoiceConsent,
  loadWorkspace,
  localDateIso,
  offsetLocalDateIso,
  productMatches,
  recordCreditPayment,
  resetWorkspace,
  saveWorkspace,
  seededProductSaleItem,
  setLanguage,
  setMode,
  setVoiceAutoSpeak,
  setVoiceConsent,
  upsertCustomer,
  upsertProduct,
  voidCreditPayment,
  voidExpense,
  voidSale,
} from './lib/storage'
import { browserSpeechSupported, createSpeechRecognition, getGuidedLangPack, getStructuredUiCopy } from './lib/voice'
import type {
  DataMode,
  DateRange,
  ExpenseCategory,
  LanguageCode,
  PaymentMethod,
  Product,
  SaleItem,
  WorkspaceData,
} from './lib/types'

type View = 'overview' | 'sales' | 'inventory' | 'expenses' | 'customers' | 'assistant' | 'settings'
type FlashTone = 'success' | 'error' | 'info'
type Flash = { tone: FlashTone; message: string } | null

const navItems: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'overview', icon: LayoutDashboard },
  { id: 'assistant', label: 'voiceAssistant', icon: Mic },
  { id: 'sales', label: 'sales', icon: ShoppingBag },
  { id: 'inventory', label: 'inventory', icon: Package },
  { id: 'expenses', label: 'expenses', icon: Receipt },
  { id: 'customers', label: 'customers', icon: Users },
  { id: 'settings', label: 'settings', icon: Settings },
]

const categoryKeys: { value: ExpenseCategory; label: string }[] = [
  { value: 'rent', label: 'rent' },
  { value: 'electricity', label: 'electricity' },
  { value: 'transportation', label: 'transportation' },
  { value: 'staff', label: 'staff' },
  { value: 'purchases', label: 'purchases' },
  { value: 'packaging', label: 'packaging' },
  { value: 'maintenance', label: 'maintenance' },
  { value: 'internet', label: 'internet' },
  { value: 'other', label: 'otherCategory' },
]

const today = () => localDateIso()
const emptyItem = (): SaleItem => ({
  productId: null,
  productName: '',
  quantity: 1,
  unitPrice: 0,
  unitCost: null,
  lineTotal: 0,
})

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function App() {
  const [mode, setModeState] = useState<DataMode>(() => getMode())
  const [language, setLanguageState] = useState<LanguageCode>(() => getLanguage() as LanguageCode)
  const [workspace, setWorkspace] = useState<WorkspaceData>(() => loadWorkspace(mode))
  const [voiceConsent, setVoiceConsentState] = useState<boolean>(() => getVoiceConsent())
  const [autoSpeak, setAutoSpeakState] = useState<boolean>(() => getVoiceAutoSpeak())
  const [view, setView] = useState<View>('overview')
  const [periodKey, setPeriodKey] = useState<DateRange['key']>('today')
  const [customStart, setCustomStart] = useState(today())
  const [customEnd, setCustomEnd] = useState(today())
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true))
  const [flash, setFlash] = useState<Flash>(null)

  // Always-active global voice bar state
  const [globalVoiceInput, setGlobalVoiceInput] = useState('')
  const [globalListening, setGlobalListening] = useState(false)
  const [queuedPrompt, setQueuedPrompt] = useState('')
  const globalRecRef = useRef<ReturnType<typeof createSpeechRecognition> | null>(null)
  const globalMicSessionRef = useRef(0)
  const submissionGuard = useRef(false)
  const t = makeTranslator(language)
  const speechAvailable = browserSpeechSupported()
  const selectedSpeechLocale = languages.find((item) => item.code === language)?.speech ?? 'en-IN'

  useEffect(() => {
    document.documentElement.lang = language === 'en' ? 'en-IN' : language
    setLanguage(language)
  }, [language])

  useEffect(() => {
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      globalRecRef.current?.stop()
    }
  }, [])

  useEffect(() => {
    if (flash) {
      const timeout = window.setTimeout(() => setFlash(null), 4200)
      return () => window.clearTimeout(timeout)
    }
  }, [flash])

  const dates = getDates(periodKey, customStart, customEnd)
  const metrics = useMemo(() => calculateMetrics(workspace, dates.start, dates.end), [workspace, dates.start, dates.end])
  const insights = useMemo(() => generateBusinessInsights(workspace), [workspace])

  const notify = (tone: FlashTone, message: string) => setFlash({ tone, message })

  const persist = (next: WorkspaceData) => {
    setWorkspace(next)
    if (!saveWorkspace(mode, next)) {
      notify('error', 'This browser could not save the latest change. Check storage permissions and try again.')
    }
  }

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

  const runGuarded = <T,>(fn: () => T): T | null => {
    if (submissionGuard.current) return null
    submissionGuard.current = true
    window.setTimeout(() => {
      submissionGuard.current = false
    }, 180)
    return fn()
  }

  const handleSaleWithId = (input: Parameters<typeof createSale>[1]): { ok: boolean; id?: string; error?: string } => {
    const res = runGuarded(() => createSale(workspace, input))
    if (!res) return { ok: false, error: 'Please wait a moment before submitting again.' }
    if (res.error) {
      notify('error', res.error)
      return { ok: false, error: res.error }
    }
    persist(res.workspace)
    notify('success', `${t('saleSaved')} · ${formatMoney(res.sale.total)}`)
    return { ok: true, id: res.sale.id }
  }

  const handleSale = (input: Parameters<typeof createSale>[1]) => handleSaleWithId(input).ok

  const handleExpenseWithId = (input: Parameters<typeof createExpense>[1]): { ok: boolean; id?: string; error?: string } => {
    const res = runGuarded(() => createExpense(workspace, input))
    if (!res) return { ok: false, error: 'Please wait a moment before submitting again.' }
    if (res.error) {
      notify('error', res.error)
      return { ok: false, error: res.error }
    }
    persist(res.workspace)
    notify('success', `${t('expenseSaved')} · ${formatMoney(res.expense.amount)}`)
    return { ok: true, id: res.expense.id }
  }

  const handleExpense = (input: Parameters<typeof createExpense>[1]) => handleExpenseWithId(input).ok

  const handleProduct = (input: Parameters<typeof upsertProduct>[1]) => {
    const res = runGuarded(() => upsertProduct(workspace, input))
    if (!res) return false
    if (res.error) {
      notify('error', res.error)
      return false
    }
    persist(res.workspace)
    notify('success', t('productSaved'))
    return true
  }

  const handleStock = (input: Parameters<typeof addStock>[1]) => {
    const res = runGuarded(() => addStock(workspace, input))
    if (!res) return false
    if (res.error) {
      notify('error', res.error)
      return false
    }
    persist(res.workspace)
    notify('success', t('stockUpdated'))
    return true
  }

  const handleCustomer = (input: Parameters<typeof upsertCustomer>[1]) => {
    const res = runGuarded(() => upsertCustomer(workspace, input))
    if (!res) return false
    if (res.error) {
      notify('error', res.error)
      return false
    }
    persist(res.workspace)
    notify('success', t('customerSaved'))
    return true
  }

  const handleCreditPayment = (input: Parameters<typeof recordCreditPayment>[1]) => {
    const res = runGuarded(() => recordCreditPayment(workspace, input))
    if (!res) return false
    if (res.error) {
      notify('error', res.error)
      return false
    }
    persist(res.workspace)
    notify('success', `${t('repaymentSaved')} · ${formatMoney(res.payment.amount)}`)
    return true
  }

  const handleUndoLast = (target: { type: 'sale' | 'expense' | 'credit_payment'; id: string }) => {
    if (target.type === 'sale') {
      persist(voidSale(workspace, target.id))
      notify('info', 'Sale voided and itemized stock restored.')
      return true
    }
    if (target.type === 'expense') {
      persist(voidExpense(workspace, target.id))
      notify('info', 'Expense voided.')
      return true
    }
    if (target.type === 'credit_payment') {
      persist(voidCreditPayment(workspace, target.id))
      notify('info', 'Credit repayment voided.')
      return true
    }
    return false
  }

  const voidSaleRecord = (id: string) => {
    if (!window.confirm('Void this sale? Itemized stock will be restored and saved in audit history.')) return
    persist(voidSale(workspace, id))
    notify('info', 'Sale voided and itemized stock restored.')
  }

  const voidExpenseRecord = (id: string) => {
    if (!window.confirm('Void this expense? The action will be saved in audit history.')) return
    persist(voidExpense(workspace, id))
    notify('info', 'Expense voided.')
  }

  const voidRepaymentRecord = (id: string) => {
    if (!window.confirm('Void this repayment? Customer balance will update immediately.')) return
    persist(voidCreditPayment(workspace, id))
    notify('info', 'Repayment voided.')
  }

  const archiveProductRecord = (id: string) => {
    if (!window.confirm('Archive this product? Existing sale history will be kept.')) return
    persist(archiveProduct(workspace, id))
    notify('info', 'Product archived.')
  }

  const resetCurrent = () => {
    if (!window.confirm(t('resetConfirm'))) return
    resetWorkspace(mode)
    setWorkspace(loadWorkspace(mode))
    notify('info', mode === 'demo' ? 'Demo data reset.' : 'My workspace reset.')
  }

  const openQuick = (target: View) => {
    setNotificationsOpen(false)
    if (globalListening && target === 'assistant') {
      globalMicSessionRef.current += 1
      try {
        globalRecRef.current?.abort?.()
      } catch {
        /* ignore */
      }
      setGlobalListening(false)
    }
    setView(target)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const launchVoiceCommand = (commandText: string) => {
    const trimmed = commandText.trim()
    if (!trimmed) return
    setQueuedPrompt(trimmed)
    setGlobalVoiceInput('')
    openQuick('assistant')
  }

  const toggleGlobalMic = () => {
    if (globalListening) {
      const hadText = globalVoiceInput.trim().length > 0
      try {
        globalRecRef.current?.stop()
      } catch {
        if (hadText) launchVoiceCommand(globalVoiceInput)
      }
      setGlobalListening(false)
      return
    }
    if (!voiceConsent) {
      notify('error', 'Browser speech recognition is disabled in Settings.')
      openQuick('assistant')
      return
    }
    if (!speechAvailable) {
      notify('info', `${t('speechUnavailable')} Opening Voice Dost — press Win + H inside the box to dictate.`)
      openQuick('assistant')
      return
    }
    const sessionId = ++globalMicSessionRef.current
    try {
      globalRecRef.current?.abort?.()
    } catch {
      /* ignore teardown */
    }
    const rec = createSpeechRecognition(
      selectedSpeechLocale,
      (finalTranscript) => {
        if (globalMicSessionRef.current !== sessionId) return
        setGlobalListening(false)
        launchVoiceCommand(finalTranscript)
      },
      (err) => {
        if (globalMicSessionRef.current !== sessionId) return
        setGlobalListening(false)
        if (err === 'permission') {
          notify('error', t('permissionDenied'))
          openQuick('assistant')
        } else if (err === 'network') {
          notify('error', 'Web Speech network blocked in this browser. Use Google Chrome or press Win + H in Voice Dost.')
          openQuick('assistant')
        } else if (err === 'audio-capture') {
          notify('error', 'No microphone audio detected. Check your Windows mic input.')
          openQuick('assistant')
        } else {
          notify('error', `Mic error: ${err}`)
        }
      },
      () => {
        if (globalMicSessionRef.current !== sessionId) return
        setGlobalListening(false)
      },
      (interim) => {
        if (globalMicSessionRef.current !== sessionId) return
        setGlobalVoiceInput(interim)
      },
      undefined,
      { autoFinishMs: null },
    )
    if (!rec) return
    globalRecRef.current = rec
    setGlobalListening(true)
    try {
      rec.start()
    } catch {
      setGlobalListening(false)
      notify('error', 'Microphone was resetting — click Speak again.')
    }
  }

  const urgentCount = insights.filter((i) => i.tone === 'warning').length

  return (
    <div className="dd-shell">
      <header className="dd-header">
        <div className="dd-header-inner">
          <div className="dd-brand-group">
            <button type="button" className="dd-brand-btn" onClick={() => openQuick('overview')}>
              <BrandMark />
            </button>
            <div className="dd-mode-toggle" role="group" aria-label="Workspace mode">
              <button type="button" className={mode === 'demo' ? 'active' : ''} onClick={() => switchMode('demo')}>
                Demo
              </button>
              <button type="button" className={mode === 'mine' ? 'active' : ''} onClick={() => switchMode('mine')}>
                My shop
              </button>
            </div>
          </div>

          <nav className="dd-top-nav" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`dd-nav-pill ${view === item.id ? 'active' : ''} ${item.id === 'assistant' ? 'voice-pill' : ''}`}
                  onClick={() => openQuick(item.id)}
                >
                  <Icon size={15} />
                  <span>{t(item.label)}</span>
                </button>
              )
            })}
          </nav>

          <div className="dd-header-utils">
            <span
              className={`network-pill ${online ? 'online' : 'offline'}`}
              title={online ? 'Browser local-first mode' : 'Offline — local records safe'}
            >
              {online ? <Wifi size={13} /> : <WifiOff size={13} />}
              <span>{online ? 'Local-first' : 'Offline safe'}</span>
            </span>

            <div className="language-select-wrap">
              <Globe2 size={15} />
              <select
                aria-label={t('language')}
                value={language}
                onChange={(event) => changeLanguage(event.target.value as LanguageCode)}
              >
                {languages.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.native}
                  </option>
                ))}
              </select>
              <ChevronDown size={13} />
            </div>

            <div className="notif-wrap">
              <button
                type="button"
                className="icon-button"
                aria-label="Shop insights and notifications"
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((v) => !v)}
              >
                <Bell size={18} />
                {urgentCount > 0 && <span className="notification-dot" />}
              </button>
              {notificationsOpen && (
                <div className="notif-popover" role="dialog" aria-label="Shop insights">
                  <div className="notif-head">
                    <strong>{t('shopInsights')}</strong>
                    <button type="button" onClick={() => setNotificationsOpen(false)} aria-label="Close">
                      <X size={14} />
                    </button>
                  </div>
                  {insights.length ? (
                    <div className="notif-list">
                      {insights.map((ins) => (
                        <button
                          type="button"
                          key={ins.id}
                          className={`notif-item tone-${ins.tone}`}
                          onClick={() => {
                            if (ins.actionView) openQuick(ins.actionView)
                          }}
                        >
                          <strong>{ins.title}</strong>
                          <small>{ins.detail}</small>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="muted-copy">{t('everythingBalanced')}</p>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="icon-button"
              onClick={() => setSetupOpen(true)}
              aria-label="Demo & setup guide"
              title="3-minute demo guide"
            >
              <CircleHelp size={18} />
            </button>
          </div>
        </div>

        {view !== 'assistant' && (
          <div className="dd-global-voice-strip">
            <div className="dd-global-voice-inner">
              <button
                type="button"
                className={`dd-global-mic ${globalListening ? 'listening' : ''}`}
                onClick={toggleGlobalMic}
                aria-label={globalListening ? t('stopListening') : t('tapToSpeak')}
              >
                {globalListening ? <MicOff size={17} /> : <Mic size={17} />}
                <span>{globalListening ? t('listening') : t('speakBtn')}</span>
              </button>

              <form
                className="dd-global-voice-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  launchVoiceCommand(globalVoiceInput)
                }}
              >
                <input
                  value={globalVoiceInput}
                  onChange={(e) => setGlobalVoiceInput(e.target.value)}
                  placeholder={
                    globalListening
                      ? getGuidedLangPack(language).askActionPrompt
                      : getStructuredUiCopy(language).globalPlaceholder
                  }
                />
                {globalVoiceInput.trim() && (
                  <button type="submit" className="dd-global-send">
                    <Send size={14} /> {t('sendBtn')}
                  </button>
                )}
              </form>

              <div className="dd-quick-lang-chips" role="group" aria-label="Voice language">
                {(['en', 'te', 'hi'] as LanguageCode[]).map((code) => (
                  <button
                    type="button"
                    key={code}
                    className={language === code ? 'active' : ''}
                    onClick={() => changeLanguage(code)}
                  >
                    {code === 'en' ? 'EN' : code === 'te' ? 'తెలుగు' : 'हिन्दी'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="dd-main">
        <div className="page-content">
          {mode === 'demo' && (
            <div className="demo-banner">
              <Sparkles size={16} />
              <span>
                <strong>{t('demoWorkspace')}</strong> · {t('demoNotice')}
              </span>
              <button type="button" onClick={() => switchMode('mine')}>
                {t('switchToMine')}
              </button>
            </div>
          )}

          {flash && (
            <div className={`flash ${flash.tone}`} role="status">
              <span className="flash-mark">
                {flash.tone === 'success' ? (
                  <Check size={15} />
                ) : flash.tone === 'error' ? (
                  <AlertTriangle size={15} />
                ) : (
                  <Activity size={15} />
                )}
              </span>
              <span>{flash.message}</span>
              <button type="button" onClick={() => setFlash(null)} aria-label="Dismiss">
                <X size={15} />
              </button>
            </div>
          )}

          {view === 'overview' && (
            <OverviewView
              workspace={workspace}
              language={language}
              metrics={metrics}
              insights={insights}
              dates={dates}
              periodKey={periodKey}
              setPeriodKey={setPeriodKey}
              customStart={customStart}
              customEnd={customEnd}
              setCustomStart={setCustomStart}
              setCustomEnd={setCustomEnd}
              t={t}
              onQuick={openQuick}
              onRunPrompt={launchVoiceCommand}
            />
          )}
          {view === 'sales' && (
            <SalesView workspace={workspace} language={language} t={t} onSave={handleSale} onVoid={voidSaleRecord} />
          )}
          {view === 'inventory' && (
            <InventoryView
              workspace={workspace}
              language={language}
              t={t}
              onSaveProduct={handleProduct}
              onStock={handleStock}
              onArchive={archiveProductRecord}
            />
          )}
          {view === 'expenses' && (
            <ExpensesView workspace={workspace} t={t} onSave={handleExpense} onVoid={voidExpenseRecord} />
          )}
          {view === 'customers' && (
            <CustomersView
              workspace={workspace}
              t={t}
              onSaveCustomer={handleCustomer}
              onRecordRepayment={handleCreditPayment}
              onVoidRepayment={voidRepaymentRecord}
            />
          )}
          {view === 'assistant' && (
            <AssistantView
              workspace={workspace}
              mode={mode}
              language={language}
              onChangeLanguage={changeLanguage}
              onChangeMode={switchMode}
              onExportData={(format) => {
                if (format === 'json') {
                  downloadFile(
                    `dukaandost-${mode}-${today()}.json`,
                    exportWorkspaceJson(workspace),
                    'application/json',
                  )
                } else {
                  downloadFile(`dukaandost-ledger-${mode}-${today()}.csv`, exportLedgerCsv(workspace), 'text/csv')
                }
              }}
              voiceConsent={voiceConsent}
              onEnableVoiceConsent={() => {
                setVoiceConsent(true)
                setVoiceConsentState(true)
                notify('success', 'Browser speech recognition enabled.')
              }}
              autoSpeak={autoSpeak}
              onToggleAutoSpeak={(next) => {
                setAutoSpeakState(next)
                setVoiceAutoSpeak(next)
              }}
              initialPrompt={queuedPrompt}
              onConsumeInitialPrompt={() => setQueuedPrompt('')}
              t={t}
              onSale={handleSaleWithId}
              onExpense={handleExpenseWithId}
              onStock={handleStock}
              onCreateProduct={handleProduct}
              onCreateCustomer={handleCustomer}
              onCreditPayment={handleCreditPayment}
              onUndoLast={handleUndoLast}
              onNavigate={openQuick}
            />
          )}
          {view === 'settings' && (
            <SettingsView
              mode={mode}
              workspace={workspace}
              language={language}
              t={t}
              onLanguage={changeLanguage}
              voiceConsent={voiceConsent}
              onVoiceConsent={(value) => {
                setVoiceConsent(value)
                setVoiceConsentState(value)
                notify('success', value ? 'Browser speech recognition enabled.' : 'Browser speech recognition disabled.')
              }}
              onReset={resetCurrent}
              onSwitchMode={switchMode}
              onOpenGuide={() => setSetupOpen(true)}
            />
          )}
        </div>
      </main>

      {setupOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="DukaanDost Guide">
          <div className="modal-card">
            <div className="panel-heading">
              <div>
                <span className="section-kicker">HACKATHON & SHOP GUIDE</span>
                <h2>How to use DukaanDost in 3 minutes</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setSetupOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="guide-steps">
              <div>
                <strong>1. Speak naturally anywhere</strong>
                <p>Use the top voice bar or Voice Dost in English, Telugu (వందలు / వేలు / ౦-౯), or Hindi. Example: “నేను ఐదు వందల రూపాయలకు అమ్మాను” or “I sold 5 bags of rice for 2,500 rupees”.</p>
              </div>
              <div>
                <strong>2. Add new inventory items by voice</strong>
                <p>Say “Add new item Sunflower Oil price 140 stock 20” or “కొత్త ఐటమ్ ఆయిల్ ధర 140 స్టాక్ 20” to add items directly into Inventory.</p>
              </div>
              <div>
                <strong>3. Review & confirm safely</strong>
                <p>Every write previews extracted details first. Edit any field inline before tapping Confirm & save.</p>
              </div>
              <div>
                <strong>4. Local-first privacy & backups</strong>
                <p>Demo and My shop workspaces use separate storage keys. Export JSON/CSV anytime from Settings.</p>
              </div>
            </div>
            <div className="preview-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setSetupOpen(false)
                  openQuick('assistant')
                }}
              >
                <Mic size={15} /> Open Voice Dost
              </button>
              <button type="button" className="primary-button" onClick={() => setSetupOpen(false)}>
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      <MobileNav view={view} t={t} onNavigate={openQuick} />
    </div>
  )
}

function BrandMark() {
  return (
    <div className="brand-mark">
      <span className="brand-icon">
        <Store size={19} strokeWidth={2.3} />
      </span>
      <span>
        <strong>
          Dukaan<span>Dost</span>
        </strong>
        <small>Voice Business Partner</small>
      </span>
    </div>
  )
}

function MobileNav({ view, t, onNavigate }: { view: View; t: (key: string) => string; onNavigate: (view: View) => void }) {
  const left = navItems.filter((item) => ['overview', 'sales'].includes(item.id))
  const right = navItems.filter((item) => ['inventory', 'customers'].includes(item.id))
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {left.map((item) => {
        const Icon = item.icon
        return (
          <button
            type="button"
            key={item.id}
            className={view === item.id ? 'active' : ''}
            onClick={() => onNavigate(item.id)}
          >
            <Icon size={19} />
            <span>{t(item.label)}</span>
          </button>
        )
      })}
      <button
        type="button"
        className={view === 'assistant' ? 'active voice-tab' : 'voice-tab'}
        onClick={() => onNavigate('assistant')}
      >
        <Mic size={20} />
        <span>{t('voiceAssistant')}</span>
      </button>
      {right.map((item) => {
        const Icon = item.icon
        return (
          <button
            type="button"
            key={item.id}
            className={view === item.id ? 'active' : ''}
            onClick={() => onNavigate(item.id)}
          >
            <Icon size={19} />
            <span>{t(item.label)}</span>
          </button>
        )
      })}
    </nav>
  )
}

function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="page-header">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  )
}

function PeriodFilter({
  periodKey,
  setPeriodKey,
  customStart,
  customEnd,
  setCustomStart,
  setCustomEnd,
  t,
}: {
  periodKey: DateRange['key']
  setPeriodKey: (value: DateRange['key']) => void
  customStart: string
  customEnd: string
  setCustomStart: (value: string) => void
  setCustomEnd: (value: string) => void
  t: (key: string) => string
}) {
  return (
    <div className="period-filter">
      <div className="filter-tabs">
        {(['today', 'yesterday', '7d', '30d', 'custom'] as const).map((key) => (
          <button type="button" key={key} className={periodKey === key ? 'active' : ''} onClick={() => setPeriodKey(key)}>
            {t(key === '7d' ? 'last7' : key === '30d' ? 'last30' : key)}
          </button>
        ))}
      </div>
      {periodKey === 'custom' && (
        <div className="custom-dates">
          <label>
            {t('from')}
            <input type="date" value={customStart} onChange={(event) => setCustomStart(event.target.value)} />
          </label>
          <label>
            {t('to')}
            <input type="date" value={customEnd} onChange={(event) => setCustomEnd(event.target.value)} />
          </label>
        </div>
      )}
    </div>
  )
}

function OverviewView({
  workspace,
  language,
  metrics,
  insights,
  dates,
  periodKey,
  setPeriodKey,
  customStart,
  customEnd,
  setCustomStart,
  setCustomEnd,
  t,
  onQuick,
  onRunPrompt,
}: {
  workspace: WorkspaceData
  language: LanguageCode
  metrics: ReturnType<typeof calculateMetrics>
  insights: ReturnType<typeof generateBusinessInsights>
  dates: { start: string; end: string }
  periodKey: DateRange['key']
  setPeriodKey: (value: DateRange['key']) => void
  customStart: string
  customEnd: string
  setCustomStart: (value: string) => void
  setCustomEnd: (value: string) => void
  t: (key: string) => string
  onQuick: (view: View) => void
  onRunPrompt: (text: string) => void
}) {
  const recent = [
    ...workspace.sales
      .filter((item) => item.saleDate >= dates.start && item.saleDate <= dates.end)
      .map((item) => ({
        type: 'sale' as const,
        date: item.createdAt,
        title:
          item.items.length === 1
            ? localizeProductName(item.items[0].productName, language)
            : `${item.items.length} items`,
        amount: item.total,
        source: item.source,
        status: item.status,
      })),
    ...workspace.expenses
      .filter((item) => item.expenseDate >= dates.start && item.expenseDate <= dates.end)
      .map((item) => ({
        type: 'expense' as const,
        date: item.createdAt,
        title: item.description,
        amount: item.amount,
        source: item.source,
        status: item.status,
      })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  return (
    <>
      <PageHeader
        eyebrow="SHOP COMMAND DECK"
        title={t('businessSnapshot')}
        subtitle={`${t('goodMorning')} — ${t('snapshotSubtitle')}`}
        action={
          <PeriodFilter
            periodKey={periodKey}
            setPeriodKey={setPeriodKey}
            customStart={customStart}
            customEnd={customEnd}
            setCustomStart={setCustomStart}
            setCustomEnd={setCustomEnd}
            t={t}
          />
        }
      />

      <section className="dd-bento-hero">
        <div className="dd-hero-left">
          <span className="dd-hero-kicker">VOICE-FIRST COMPANION · ENGLISH · తెలుగు · हिन्दी</span>
          <h2>{t('runCounterHeadline')}</h2>
          <p>{t('runCounterSub')}</p>
          <div className="dd-hero-actions">
            <button type="button" className="primary-button" onClick={() => onQuick('assistant')}>
              <Mic size={16} /> {t('askDukaanDost')}
            </button>
            <button type="button" className="secondary-button" onClick={() => onQuick('sales')}>
              <Plus size={15} /> {t('recordSale')}
            </button>
            <button type="button" className="secondary-button" onClick={() => onQuick('inventory')}>
              <Package size={15} /> {t('addProduct')}
            </button>
          </div>
        </div>
        <div className="dd-hero-right">
          <span className="dd-try-label">{getStructuredUiCopy(language).overviewLabel}</span>
          <div className="dd-try-list">
            {getStructuredUiCopy(language).overviewDemoPrompts.map((promptText) => (
              <button type="button" key={promptText} onClick={() => onRunPrompt(promptText)}>
                {promptText}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="metric-grid">
        <MetricCard
          label={t('totalSales')}
          value={formatCompactMoney(metrics.sales)}
          icon={TrendingUp}
          tone="green"
          meta={
            metrics.creditGiven > 0
              ? `${formatMoney(metrics.cashReceived)} received · ${formatMoney(metrics.creditGiven)} udhaar`
              : periodKey === 'today'
                ? 'Across completed sales'
                : `${dates.start} → ${dates.end}`
          }
        />
        <MetricCard
          label={t('totalExpenses')}
          value={formatCompactMoney(metrics.expenses)}
          icon={WalletCards}
          tone="orange"
          meta="Business expenses only"
        />
        <MetricCard
          label={t('netBalance')}
          value={formatCompactMoney(metrics.netAfterExpenses)}
          icon={IndianRupee}
          tone="blue"
          meta={
            metrics.grossProfit !== null
              ? `Gross profit ${formatMoney(metrics.grossProfit)} · COGS ${formatMoney(metrics.cogs)}`
              : t('profitUnavailable')
          }
        />
        <MetricCard
          label={t('inventoryValue')}
          value={metrics.inventoryValue === null ? '—' : formatCompactMoney(metrics.inventoryValue)}
          icon={Package}
          tone="purple"
          meta={
            metrics.inventoryValue === null
              ? 'Add purchase costs'
              : `${metrics.lowStockCount} low-stock alert${metrics.lowStockCount === 1 ? '' : 's'}`
          }
          unavailable={metrics.inventoryValue === null}
        />
      </div>

      <div className="overview-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">LAST 7 DAYS</span>
              <h2>{t('salesVsExpenses')}</h2>
            </div>
            <div className="legend">
              <span>
                <i className="legend-dot sales-dot" />
                {t('salesLabel')}
              </span>
              <span>
                <i className="legend-dot expense-dot" />
                {t('expensesLabel')}
              </span>
            </div>
          </div>
          <SalesChart workspace={workspace} />
        </section>

        <section className="panel signals-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">AT A GLANCE & INSIGHTS</span>
              <h2>{t('todaySummary')}</h2>
            </div>
            <Activity size={18} className="panel-icon" />
          </div>
          <div className="signal-list">
            <Signal icon={IndianRupee} label={t('transactions')} value={String(metrics.transactionCount)} detail="completed records" />
            <Signal
              icon={AlertTriangle}
              label={t('lowStock')}
              value={String(metrics.lowStockCount)}
              detail={metrics.lowStockCount ? 'needs a look today' : 'nothing urgent'}
              warning={metrics.lowStockCount > 0}
            />
            <Signal
              icon={Users}
              label={t('creditDue')}
              value={formatCompactMoney(metrics.outstandingCredit)}
              detail="customer udhaar balance"
              warning={metrics.outstandingCredit > 0}
            />
            <Signal
              icon={ClipboardList}
              label="Net operating profit"
              value={metrics.netOperatingProfit === null ? '—' : formatCompactMoney(metrics.netOperatingProfit)}
              detail={metrics.netOperatingProfit === null ? 'add product costs for profit' : 'sales minus COGS & expenses'}
            />
          </div>
          {insights.length > 0 && (
            <div className="insight-chips">
              {insights.slice(0, 2).map((ins) => (
                <button
                  type="button"
                  key={ins.id}
                  className={`insight-chip tone-${ins.tone}`}
                  onClick={() => ins.actionView && onQuick(ins.actionView)}
                >
                  <strong>{ins.title}</strong>
                  <small>{ins.detail}</small>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="overview-grid lower">
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">PERIOD ACTIVITY</span>
              <h2>{t('recentActivity')}</h2>
            </div>
            <button type="button" className="text-button" onClick={() => onQuick('sales')}>
              {t('viewAll')} <ArrowUpRight size={14} />
            </button>
          </div>
          {recent.length ? (
            <div className="activity-list">
              {recent.map((item, index) => (
                <ActivityRow key={`${item.type}-${item.date}-${index}`} item={item} t={t} />
              ))}
            </div>
          ) : (
            <EmptyState icon={Activity} title={t('noTransactions')} detail={t('emptySalesDetail')} />
          )}
        </section>

        <section className="panel quick-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">SHORTCUTS</span>
              <h2>{t('quickActions')}</h2>
            </div>
            <Zap size={18} className="panel-icon" />
          </div>
          <div className="quick-action-list">
            <QuickAction icon={Mic} label={t('askDukaanDost')} detail="Speak in EN / తెలుగు / हिन्दी" onClick={() => onQuick('assistant')} />
            <QuickAction icon={ShoppingBag} label={t('recordSale')} detail="Cash, UPI, card or udhaar" onClick={() => onQuick('sales')} />
            <QuickAction icon={Receipt} label={t('addExpense')} detail="Rent, power, travel" onClick={() => onQuick('expenses')} />
            <QuickAction icon={Users} label={t('customers')} detail="Track udhaar & repayments" onClick={() => onQuick('customers')} />
          </div>
        </section>
      </div>

      <section className="panel history-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">LEDGER</span>
            <h2>{t('transactionHistory')}</h2>
          </div>
          <button type="button" className="ghost-button" onClick={() => onQuick('sales')}>
            <ListFilter size={15} /> {t('viewAll')}
          </button>
        </div>
        <TransactionTable workspace={workspace} t={t} limit={6} />
      </section>
    </>
  )
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
  meta,
  unavailable = false,
}: {
  label: string
  value: string
  icon: LucideIcon
  tone: string
  meta: string
  unavailable?: boolean
}) {
  return (
    <article className={`metric-card tone-${tone} ${unavailable ? 'unavailable' : ''}`}>
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon">
          <Icon size={17} />
        </span>
      </div>
      <strong>{value}</strong>
      <small title={meta}>{meta}</small>
    </article>
  )
}

function QuickAction({
  icon: Icon,
  label,
  detail,
  onClick,
}: {
  icon: LucideIcon
  label: string
  detail: string
  onClick: () => void
}) {
  return (
    <button type="button" className="quick-action" onClick={onClick}>
      <span className="quick-icon">
        <Icon size={18} />
      </span>
      <span>
        <strong>{label}</strong>
        <small>{detail}</small>
      </span>
      <ArrowUpRight size={15} />
    </button>
  )
}

function SalesChart({ workspace }: { workspace: WorkspaceData }) {
  const points = Array.from({ length: 7 }, (_, index) => {
    const key = offsetLocalDateIso(6 - index)
    const [y, m, d] = key.split('-').map(Number)
    const dt = new Date(y, m - 1, d)
    return {
      key,
      label: new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(dt).slice(0, 2),
      sales: workspace.sales
        .filter((sale) => sale.status === 'completed' && sale.saleDate === key)
        .reduce((sum, sale) => sum + sale.total, 0),
      expenses: workspace.expenses
        .filter((expense) => expense.status === 'completed' && expense.expenseDate === key)
        .reduce((sum, expense) => sum + expense.amount, 0),
    }
  })
  const max = Math.max(...points.flatMap((point) => [point.sales, point.expenses]), 100)
  const coords = (key: 'sales' | 'expenses') =>
    points.map((point, index) => ({
      x: (index / 6) * 100,
      y: 92 - (point[key] / max) * 80,
      val: point[key],
      label: point.label,
    }))
  const salesCoords = coords('sales')
  const expenseCoords = coords('expenses')
  const makePath = (pts: { x: number; y: number }[]) =>
    pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ')
  const makeArea = (pts: { x: number; y: number }[]) => `${makePath(pts)} L 100 94 L 0 94 Z`

  return (
    <div className="chart-wrap">
      <div className="chart-y-labels">
        <span>{formatCompactMoney(max)}</span>
        <span>{formatCompactMoney(max / 2)}</span>
        <span>₹0</span>
      </div>
      <div className="chart-area">
        <div className="chart-grid-lines">
          <i />
          <i />
          <i />
          <i />
        </div>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="chart-svg"
          aria-label="Sales and expenses over the last seven days"
        >
          <path d={makeArea(salesCoords)} className="chart-area-sales" />
          <path d={makePath(salesCoords)} className="chart-line chart-sales" />
          <path d={makePath(expenseCoords)} className="chart-line chart-expenses" />
          {salesCoords.map((pt, idx) => (
            <circle key={`s-${idx}`} cx={pt.x} cy={pt.y} r="1.7" className="chart-point sales-point">
              <title>{`${pt.label} sales: ${formatMoney(pt.val)}`}</title>
            </circle>
          ))}
          {expenseCoords.map((pt, idx) => (
            <circle key={`e-${idx}`} cx={pt.x} cy={pt.y} r="1.7" className="chart-point expense-point">
              <title>{`${pt.label} expenses: ${formatMoney(pt.val)}`}</title>
            </circle>
          ))}
        </svg>
        <div className="chart-labels">
          {points.map((point) => (
            <span key={point.key}>{point.label}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

function ActivityRow({
  item,
  t,
}: {
  item: { type: 'sale' | 'expense'; date: string; title: string; amount: number; source: string; status: string }
  t: (key: string) => string
}) {
  return (
    <div className={`activity-row ${item.status === 'voided' ? 'is-voided' : ''}`}>
      <span className={`activity-icon ${item.type}`}>
        {item.type === 'sale' ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}
      </span>
      <span className="activity-main">
        <strong>{item.title}</strong>
        <small>
          {formatDateTime(item.date)} · {item.source === 'voice' ? t('voice') : t('manual')}
        </small>
      </span>
      <span className={`activity-amount ${item.type}`}>
        {item.type === 'sale' ? '+' : '−'}
        {formatMoney(item.amount)}
      </span>
      <span className={`status-pill ${item.status === 'voided' ? 'muted' : ''}`}>
        {item.status === 'completed' ? t('completed') : t('voided')}
      </span>
    </div>
  )
}

function Signal({
  icon: Icon,
  label,
  value,
  detail,
  warning = false,
}: {
  icon: LucideIcon
  label: string
  value: string
  detail: string
  warning?: boolean
}) {
  return (
    <div className={`signal ${warning ? 'warning' : ''}`}>
      <span className="signal-icon">
        <Icon size={16} />
      </span>
      <span>
        <strong>{label}</strong>
        <small>{detail}</small>
      </span>
      <b>{value}</b>
    </div>
  )
}

function EmptyState({
  icon: Icon,
  title,
  detail,
  action,
}: {
  icon: LucideIcon
  title: string
  detail: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={22} />
      </span>
      <strong>{title}</strong>
      <p>{detail}</p>
      {action}
    </div>
  )
}

function SalesView({
  workspace,
  language,
  t,
  onSave,
  onVoid,
}: {
  workspace: WorkspaceData
  language: LanguageCode
  t: (key: string) => string
  onSave: (input: Parameters<typeof createSale>[1]) => boolean
  onVoid: (id: string) => void
}) {
  const [saleMode, setSaleMode] = useState<'itemized' | 'quick'>('itemized')
  const [items, setItems] = useState<SaleItem[]>([emptyItem()])
  const [discount, setDiscount] = useState('0')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [customerName, setCustomerName] = useState('')
  const [saleDate, setSaleDate] = useState(today())
  const [note, setNote] = useState('')
  const [quickAmount, setQuickAmount] = useState('')
  const [search, setSearch] = useState('')
  const [showVoided, setShowVoided] = useState(false)

  const activeProducts = workspace.products.filter((product) => !product.archived)

  const filteredSales = workspace.sales.filter((sale) => {
    if (!showVoided && sale.status === 'voided') return false
    const hay = `${sale.items.map((item) => `${item.productName} ${localizeProductName(item.productName, language)}`).join(' ')} ${sale.total} ${sale.paymentMethod} ${sale.customerName ?? ''} ${sale.note} ${sale.saleDate}`.toLowerCase()
    return hay.includes(search.toLowerCase().trim())
  })

  const updateItem = (index: number, patch: Partial<SaleItem>) =>
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              ...patch,
              lineTotal: Math.max(0, (patch.quantity ?? item.quantity) * (patch.unitPrice ?? item.unitPrice)),
            }
          : item,
      ),
    )

  const chooseProduct = (index: number, productId: string) => {
    const product = activeProducts.find((candidate) => candidate.id === productId)
    if (product) {
      setItems((current) => current.map((item, itemIndex) => (itemIndex === index ? seededProductSaleItem(product) : item)))
    } else {
      updateItem(index, { productId: null, productName: '', unitCost: null, unitPrice: 0 })
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const inputItems =
      saleMode === 'quick'
        ? [
            {
              productId: null,
              productName: 'Quick counter sale',
              quantity: 1,
              unitPrice: Number(quickAmount),
              unitCost: null,
              lineTotal: Number(quickAmount),
            },
          ]
        : items
    if (
      onSave({
        items: inputItems,
        discount: Number(discount) || 0,
        paymentMethod,
        customerName: paymentMethod === 'credit' ? customerName : '',
        saleDate,
        note,
        source: 'manual',
      })
    ) {
      setItems([emptyItem()])
      setDiscount('0')
      setQuickAmount('')
      setCustomerName('')
      setNote('')
      setSaleDate(today())
    }
  }

  const total =
    saleMode === 'quick'
      ? Math.max(0, (Number(quickAmount) || 0) - (Number(discount) || 0))
      : Math.max(0, items.reduce((sum, item) => sum + item.lineTotal, 0) - (Number(discount) || 0))

  return (
    <>
      <PageHeader
        eyebrow="RECORD KEEPING"
        title={t('sales')}
        subtitle="Capture every sale once. Itemized stock stays accurate; quick sales stay quick."
        action={
          <button
            type="button"
            className="primary-button"
            onClick={() => document.getElementById('new-sale-form')?.scrollIntoView({ behavior: 'smooth' })}
          >
            <Plus size={17} /> {t('newSale')}
          </button>
        }
      />

      <div className="form-and-side">
        <form id="new-sale-form" className="panel form-panel" onSubmit={submit}>
          <div className="panel-heading">
            <div>
              <span className="section-kicker">NEW ENTRY</span>
              <h2>{t('newSale')}</h2>
            </div>
            <div className="mode-switch">
              <button
                type="button"
                className={saleMode === 'itemized' ? 'active' : ''}
                onClick={() => setSaleMode('itemized')}
              >
                {t('itemized')}
              </button>
              <button
                type="button"
                className={saleMode === 'quick' ? 'active' : ''}
                onClick={() => setSaleMode('quick')}
              >
                {t('unitemized')}
              </button>
            </div>
          </div>

          {saleMode === 'itemized' ? (
            <div className="sale-lines">
              {items.map((item, index) => (
                <div className="sale-line" key={index}>
                  <div className="field grow">
                    <label>
                      {t('product')} <span className="required">*</span>
                    </label>
                    <select value={item.productId ?? ''} onChange={(event) => chooseProduct(index, event.target.value)}>
                      <option value="">{t('chooseProduct')}</option>
                      {activeProducts.map((product) => (
                        <option key={product.id} value={product.id}>
                          {localizeProductName(product.name, language)} · {formatMoney(product.sellingPrice)} ({product.stock} left)
                        </option>
                      ))}
                    </select>
                    {!activeProducts.length && (
                      <small className="field-hint">Add a product in Inventory first, or use a quick sale.</small>
                    )}
                  </div>
                  <div className="field small-field">
                    <label>{t('quantity')}</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={item.quantity || ''}
                      onChange={(event) => updateItem(index, { quantity: Number(event.target.value) })}
                    />
                  </div>
                  <div className="field small-field">
                    <label>{t('price')}</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice || ''}
                      onChange={(event) => updateItem(index, { unitPrice: Number(event.target.value) })}
                    />
                  </div>
                  <div className="line-total">
                    <span>{t('totalLabel')}</span>
                    <strong>{formatMoney(item.lineTotal)}</strong>
                  </div>
                  {items.length > 1 && (
                    <button
                      type="button"
                      className="remove-line"
                      onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                      aria-label="Remove item"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
              <button type="button" className="add-line" onClick={() => setItems((current) => [...current, emptyItem()])}>
                <Plus size={15} /> {t('addItem')}
              </button>
            </div>
          ) : (
            <div className="quick-sale-card">
              <span className="quick-sale-icon">
                <Zap size={20} />
              </span>
              <div>
                <strong>{t('fastUnitemized')}</strong>
                <p>{t('fastUnitemizedSub')}</p>
              </div>
              <div className="field amount-field">
                <label>
                  {t('amount')} <span className="required">*</span>
                </label>
                <div className="currency-input">
                  <span>₹</span>
                  <input
                    autoFocus
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={quickAmount}
                    onChange={(event) => setQuickAmount(event.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="field">
              <label>{t('discount')}</label>
              <div className="currency-input">
                <span>₹</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(event) => setDiscount(event.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label>{t('date')}</label>
              <input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} />
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label>{t('paymentMethod')}</label>
              <div className="payment-options">
                {(['cash', 'upi', 'card', 'credit', 'other'] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    className={paymentMethod === method ? 'active' : ''}
                    onClick={() => setPaymentMethod(method)}
                  >
                    {method === 'cash' ? (
                      <IndianRupee size={14} />
                    ) : method === 'upi' ? (
                      <Zap size={14} />
                    ) : method === 'card' ? (
                      <CreditCard size={14} />
                    ) : method === 'credit' ? (
                      <Users size={14} />
                    ) : (
                      <WalletCards size={14} />
                    )}
                    {t(method)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {paymentMethod === 'credit' && (
            <div className="form-row">
              <div className="field">
                <label>
                  {t('customerName')} <span className="required">*</span>
                </label>
                <input
                  required
                  list="dukaandost-customers"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Select or type customer name"
                />
                <datalist id="dukaandost-customers">
                  {workspace.customers.map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
              </div>
              <div className="field">
                <label>Note (optional)</label>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Promise date or note" />
              </div>
            </div>
          )}

          <div className="form-total">
            <span>{t('saleTotal')}</span>
            <strong>{formatMoney(total)}</strong>
          </div>
          <button className="primary-button full-button" type="submit">
            <Check size={17} /> {t('saveSale')}
          </button>
        </form>

        <div className="side-stack">
          <section className="panel tip-card">
            <span className="tip-icon">
              <Mic size={19} />
            </span>
            <span className="section-kicker">STRUCTURED VOICE</span>
            <h3>{getStructuredUiCopy(language).overviewDemoPrompts[0]}</h3>
            <p>DukaanDost validates your exact slots, checks stock, and shows a preview before saving.</p>
          </section>
          <section className="panel low-stock-card">
            <div className="panel-heading">
              <h2>{t('lowStock')}</h2>
              <AlertTriangle size={17} className="warning-icon" />
            </div>
            {workspace.products
              .filter((product) => !product.archived && product.stock <= product.minimumStock)
              .slice(0, 4)
              .map((product) => (
                <div className="low-stock-row" key={product.id}>
                  <span>{localizeProductName(product.name, language)}</span>
                  <strong>{product.stock} left</strong>
                </div>
              ))}
            {!workspace.products.some((product) => !product.archived && product.stock <= product.minimumStock) && (
              <p className="muted-copy">{t('comfortablyStocked')}</p>
            )}
          </section>
        </div>
      </div>

      <section className="panel history-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">LEDGER</span>
            <h2>{t('transactionHistory')}</h2>
          </div>
          <div className="table-tools">
            <div className="search-box">
              <Search size={15} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchSales')} />
            </div>
            <button
              type="button"
              className={`filter-toggle ${showVoided ? 'active' : ''}`}
              onClick={() => setShowVoided((v) => !v)}
            >
              <Filter size={14} /> Show voided
            </button>
          </div>
        </div>
        <TransactionTable
          workspace={{ ...workspace, sales: filteredSales, expenses: [] }}
          language={language}
          t={t}
          includeVoided={showVoided}
          onVoidSale={onVoid}
        />
      </section>
    </>
  )
}

function InventoryView({
  workspace,
  language,
  t,
  onSaveProduct,
  onStock,
  onArchive,
}: {
  workspace: WorkspaceData
  language: LanguageCode
  t: (key: string) => string
  onSaveProduct: (input: Parameters<typeof upsertProduct>[1]) => boolean
  onStock: (input: Parameters<typeof addStock>[1]) => boolean
  onArchive: (id: string) => void
}) {
  const blank: Omit<Product, 'createdAt' | 'updatedAt'> = {
    id: '',
    name: '',
    category: '',
    sku: '',
    purchaseCost: null,
    sellingPrice: 0,
    stock: 0,
    minimumStock: 0,
    archived: false,
  }
  const [productForm, setProductForm] = useState(blank)
  const [showProductForm, setShowProductForm] = useState(false)
  const [stockForm, setStockForm] = useState({ productId: '', quantity: '', reason: '', exceptional: false })
  const [search, setSearch] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const productFormRef = useRef<HTMLElement | null>(null)

  const visible = workspace.products.filter(
    (product) =>
      !product.archived && productMatches(product, search) && (!lowOnly || product.stock <= product.minimumStock),
  )

  const submitProduct = (event: FormEvent) => {
    event.preventDefault()
    if (onSaveProduct(productForm)) {
      setProductForm(blank)
      setShowProductForm(false)
    }
  }

  const submitStock = (event: FormEvent) => {
    event.preventDefault()
    if (
      onStock({
        productId: stockForm.productId,
        quantity: Number(stockForm.quantity),
        reason: stockForm.reason,
        source: 'manual',
        exceptional: stockForm.exceptional,
      })
    ) {
      setStockForm({ productId: '', quantity: '', reason: '', exceptional: false })
    }
  }

  const openEditProduct = (product: Product) => {
    setProductForm({
      id: product.id,
      name: product.name,
      category: product.category,
      sku: product.sku,
      purchaseCost: product.purchaseCost,
      sellingPrice: product.sellingPrice,
      stock: product.stock,
      minimumStock: product.minimumStock,
      archived: product.archived,
    })
    setShowProductForm(true)
    window.setTimeout(() => productFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }

  return (
    <>
      <PageHeader
        eyebrow="SHELF CONTROL"
        title={t('inventory')}
        subtitle="Know what is on the shelf, what is running low, or add new items by voice."
        action={
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              setProductForm(blank)
              setShowProductForm(true)
            }}
          >
            <Plus size={17} /> {t('addProduct')}
          </button>
        }
      />

      <div className="inventory-top-grid">
        <section className="panel stock-action-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">STOCK MOVEMENT</span>
              <h2>{t('stockPurchase')}</h2>
            </div>
            <Truck size={18} className="panel-icon" />
          </div>
          <form onSubmit={submitStock}>
            <div className="form-row">
              <div className="field grow">
                <label>{t('product')}</label>
                <select
                  required
                  value={stockForm.productId}
                  onChange={(event) => setStockForm({ ...stockForm, productId: event.target.value })}
                >
                  <option value="">{t('chooseProduct')}</option>
                  {workspace.products
                    .filter((product) => !product.archived)
                    .map((product) => (
                      <option key={product.id} value={product.id}>
                        {localizeProductName(product.name, language)} · {product.stock} in stock
                      </option>
                    ))}
                </select>
              </div>
              <div className="field small-field">
                <label>{t('addQuantity')}</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={stockForm.quantity}
                  onChange={(event) => setStockForm({ ...stockForm, quantity: event.target.value })}
                  placeholder="+10 or -2"
                />
              </div>
            </div>
            <div className="field">
              <label>{t('reason')}</label>
              <input
                value={stockForm.reason}
                onChange={(event) => setStockForm({ ...stockForm, reason: event.target.value })}
                placeholder="Wholesale purchase, damaged, count correction…"
              />
            </div>
            {Number(stockForm.quantity) < 0 && (
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={stockForm.exceptional}
                  onChange={(e) => setStockForm({ ...stockForm, exceptional: e.target.checked })}
                />
                <span>{t('allowNegativeStock')}</span>
              </label>
            )}
            <button className="secondary-button" type="submit">
              <Plus size={16} /> {t('saveStock')}
            </button>
          </form>
        </section>

        <section className="panel inventory-summary-panel">
          <div className="summary-stat">
            <span className="summary-icon green">
              <Package size={18} />
            </span>
            <span>
              <small>{t('productsTracked')}</small>
              <strong>{workspace.products.filter((product) => !product.archived).length}</strong>
            </span>
          </div>
          <div className="summary-stat">
            <span className="summary-icon orange">
              <AlertTriangle size={18} />
            </span>
            <span>
              <small>{t('needsAttention')}</small>
              <strong>
                {workspace.products.filter((product) => !product.archived && product.stock <= product.minimumStock).length}
              </strong>
            </span>
          </div>
          <div className="summary-stat">
            <span className="summary-icon blue">
              <IndianRupee size={18} />
            </span>
            <span>
              <small>{t('unitsOnHand')}</small>
              <strong>{workspace.products.reduce((sum, product) => sum + (product.archived ? 0 : product.stock), 0)}</strong>
            </span>
          </div>
        </section>
      </div>

      {showProductForm && (
        <section ref={productFormRef} className="panel inline-form-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">PRODUCT DETAILS</span>
              <h2>{productForm.id ? t('editProduct') : t('addProduct')}</h2>
            </div>
            <button type="button" className="icon-button" onClick={() => setShowProductForm(false)} aria-label="Close">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={submitProduct}>
            <div className="form-grid">
              <div className="field wide">
                <label>
                  {t('product')} <span className="required">*</span>
                </label>
                <input
                  required
                  value={productForm.name}
                  onChange={(event) => setProductForm({ ...productForm, name: event.target.value })}
                  placeholder="e.g. Tata Tea 250g"
                />
              </div>
              <div className="field">
                <label>{t('categoryOptional')}</label>
                <input
                  value={productForm.category}
                  onChange={(event) => setProductForm({ ...productForm, category: event.target.value })}
                  placeholder="Groceries"
                />
              </div>
              <div className="field">
                <label>{t('sku')}</label>
                <input
                  value={productForm.sku}
                  onChange={(event) => setProductForm({ ...productForm, sku: event.target.value })}
                  placeholder="Optional"
                />
              </div>
              <div className="field">
                <label>{t('purchaseCost')}</label>
                <div className="currency-input">
                  <span>₹</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.purchaseCost ?? ''}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        purchaseCost: event.target.value === '' ? null : Number(event.target.value),
                      })
                    }
                    placeholder="Optional"
                  />
                </div>
              </div>
              <div className="field">
                <label>
                  {t('sellingPrice')} <span className="required">*</span>
                </label>
                <div className="currency-input">
                  <span>₹</span>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.sellingPrice}
                    onChange={(event) => setProductForm({ ...productForm, sellingPrice: Number(event.target.value) })}
                  />
                </div>
              </div>
              <div className="field">
                <label>{t('stock')}</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={productForm.stock}
                  onChange={(event) => setProductForm({ ...productForm, stock: Number(event.target.value) })}
                />
              </div>
              <div className="field">
                <label>{t('minimumStock')}</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={productForm.minimumStock}
                  onChange={(event) => setProductForm({ ...productForm, minimumStock: Number(event.target.value) })}
                />
              </div>
            </div>
            <button className="primary-button" type="submit">
              <Check size={16} /> {t('saveProduct')}
            </button>
          </form>
        </section>
      )}

      <section className="panel history-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">CATALOGUE</span>
            <h2>{t('products')}</h2>
          </div>
          <div className="table-tools">
            <div className="search-box">
              <Search size={15} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchProducts')} />
            </div>
            <button type="button" className={`filter-toggle ${lowOnly ? 'active' : ''}`} onClick={() => setLowOnly(!lowOnly)}>
              <Filter size={15} /> {t('lowStockOnly')}
            </button>
          </div>
        </div>
        {visible.length ? (
          <div className="product-table">
            <div className="product-table-head">
              <span>{t('product')}</span>
              <span>{t('category')} / {t('sku')}</span>
              <span>{t('price')}</span>
              <span>{t('stock')}</span>
              <span> </span>
            </div>
            {visible.map((product) => (
              <div className="product-row" key={product.id}>
                <span className="product-name-cell">
                  <span className="product-avatar">
                    <Package size={16} />
                  </span>
                  <span>
                    <strong>{localizeProductName(product.name, language)}</strong>
                    <small>{product.purchaseCost === null ? 'Cost not set' : `Cost ${formatMoney(product.purchaseCost)}`}</small>
                  </span>
                </span>
                <span>
                  <strong>{product.category}</strong>
                  <small>{product.sku || 'No SKU'}</small>
                </span>
                <span>
                  <strong>{formatMoney(product.sellingPrice)}</strong>
                  <small>{t('sellingPrice')}</small>
                </span>
                <span>
                  <strong className={product.stock <= product.minimumStock ? 'stock-warning' : ''}>{product.stock}</strong>
                  <small>min {product.minimumStock}</small>
                </span>
                <span className="product-actions">
                  <button
                    type="button"
                    className="icon-button small"
                    onClick={() => openEditProduct(product)}
                    aria-label={`Edit ${localizeProductName(product.name, language)}`}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-button small archive-button"
                    onClick={() => onArchive(product.id)}
                    aria-label={`Archive ${localizeProductName(product.name, language)}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Package}
            title={t('emptyProducts')}
            detail={t('emptyProductsDetail')}
            action={
              <button type="button" className="secondary-button" onClick={() => setShowProductForm(true)}>
                <Plus size={15} /> {t('addProduct')}
              </button>
            }
          />
        )}
      </section>

      <section className="panel history-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">AUDIT TRAIL</span>
            <h2>{t('stockHistory')}</h2>
          </div>
        </div>
        {workspace.inventoryMovements.length ? (
          <div className="expense-table">
            {workspace.inventoryMovements.slice(0, 15).map((m) => (
              <div className="expense-row" key={m.id}>
                <span className={`activity-icon ${m.quantity >= 0 ? 'sale' : 'expense'}`}>
                  {m.quantity >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                </span>
                <span className="activity-main">
                  <strong>{localizeProductName(m.productName, language)}</strong>
                  <small>
                    {formatDateTime(m.createdAt)} · {m.type} · {m.reason} ({m.source})
                  </small>
                </span>
                <span className="receipt-ref" />
                <span className={`activity-amount ${m.quantity >= 0 ? 'sale' : 'expense'}`}>
                  {m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                </span>
                <span className="status-pill">{m.type}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted-copy">{t('noStockMovements')}</p>
        )}
      </section>
    </>
  )
}

function ExpensesView({
  workspace,
  t,
  onSave,
  onVoid,
}: {
  workspace: WorkspaceData
  t: (key: string) => string
  onSave: (input: Parameters<typeof createExpense>[1]) => boolean
  onVoid: (id: string) => void
}) {
  const [form, setForm] = useState({
    amount: '',
    category: 'electricity' as ExpenseCategory | string,
    customCategory: '',
    description: '',
    expenseDate: today(),
    receiptReference: '',
  })
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const completedExpenses = workspace.expenses.filter((e) => e.status === 'completed')
  const totalCompletedSpend = completedExpenses.reduce((sum, expense) => sum + expense.amount, 0)

  const allCategories = Array.from(
    new Set([...categoryKeys.map((c) => c.value), ...workspace.expenses.map((e) => e.category).filter(Boolean)]),
  )

  const visible = workspace.expenses
    .filter((expense) => {
      const hay = `${expense.description} ${expense.category} ${expense.receiptReference} ${expense.amount}`.toLowerCase()
      return hay.includes(search.toLowerCase().trim()) && (categoryFilter === 'all' || expense.category === categoryFilter)
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const resolvedCategory = form.category === '__custom__' ? form.customCategory.trim() || 'other' : form.category
    if (
      onSave({
        amount: Number(form.amount),
        category: resolvedCategory,
        description: form.description,
        expenseDate: form.expenseDate,
        receiptReference: form.receiptReference,
        source: 'manual',
      })
    ) {
      setForm({
        amount: '',
        category: 'electricity',
        customCategory: '',
        description: '',
        expenseDate: today(),
        receiptReference: '',
      })
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="OUTGOINGS"
        title={t('expenses')}
        subtitle="Keep business costs visible, categorized, and easy to review."
        action={
          <button
            type="button"
            className="primary-button"
            onClick={() => document.getElementById('new-expense-form')?.scrollIntoView({ behavior: 'smooth' })}
          >
            <Plus size={17} /> {t('newExpense')}
          </button>
        }
      />

      <div className="form-and-side">
        <form id="new-expense-form" className="panel form-panel" onSubmit={submit}>
          <div className="panel-heading">
            <div>
              <span className="section-kicker">NEW ENTRY</span>
              <h2>{t('newExpense')}</h2>
            </div>
            <Receipt size={18} className="panel-icon" />
          </div>
          <div className="form-grid">
            <div className="field">
              <label>
                {t('amount')} <span className="required">*</span>
              </label>
              <div className="currency-input">
                <span>₹</span>
                <input
                  required
                  min="0.01"
                  type="number"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>
            <div className="field">
              <label>{t('category')}</label>
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                {categoryKeys.map((item) => (
                  <option key={item.value} value={item.value}>
                    {t(item.label)}
                  </option>
                ))}
                <option value="__custom__">+ Custom category</option>
              </select>
            </div>
            {form.category === '__custom__' && (
              <div className="field">
                <label>{t('customCategoryName')}</label>
                <input
                  required
                  value={form.customCategory}
                  onChange={(e) => setForm({ ...form, customCategory: e.target.value })}
                  placeholder="e.g. Festival decor"
                />
              </div>
            )}
            <div className="field wide">
              <label>
                {t('description')} <span className="required">*</span>
              </label>
              <input
                required
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="e.g. Shop electricity bill"
              />
            </div>
            <div className="field">
              <label>{t('date')}</label>
              <input
                type="date"
                value={form.expenseDate}
                onChange={(event) => setForm({ ...form, expenseDate: event.target.value })}
              />
            </div>
            <div className="field">
              <label>{t('receiptReference')}</label>
              <input
                value={form.receiptReference}
                onChange={(event) => setForm({ ...form, receiptReference: event.target.value })}
                placeholder="Optional"
              />
            </div>
          </div>
          <button className="primary-button full-button" type="submit">
            <Check size={17} /> {t('saveExpense')}
          </button>
        </form>

        <div className="side-stack">
          <section className="panel tip-card expense-tip">
            <span className="tip-icon">
              <WalletCards size={19} />
            </span>
            <span className="section-kicker">PLAIN BOOKKEEPING</span>
            <h3>{t('businessCostsHeading')}</h3>
            <p>Say “I spent 500 rupees on transportation” in Voice Dost to log expenses hands-free.</p>
          </section>
          <section className="panel category-card">
            <div className="panel-heading">
              <h2>{t('spendByCategory')}</h2>
              <BarChart3 size={17} className="panel-icon" />
            </div>
            {allCategories
              .map((cat) => ({
                cat,
                total: completedExpenses
                  .filter((expense) => expense.category === cat)
                  .reduce((sum, expense) => sum + expense.amount, 0),
              }))
              .filter((row) => row.total > 0)
              .sort((a, b) => b.total - a.total)
              .slice(0, 6)
              .map(({ cat, total }) => (
                <div className="category-meter" key={cat}>
                  <span>{t(cat === 'other' ? 'otherCategory' : cat)}</span>
                  <strong>{formatMoney(total)}</strong>
                  <i>
                    <b style={{ width: `${Math.min(100, (total / Math.max(1, totalCompletedSpend)) * 100)}%` }} />
                  </i>
                </div>
              ))}
            {totalCompletedSpend === 0 && <p className="muted-copy">{t('noCompletedExpenses')}</p>}
          </section>
        </div>
      </div>

      <section className="panel history-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">LEDGER</span>
            <h2>{t('transactionHistory')}</h2>
          </div>
          <div className="table-tools">
            <div className="search-box">
              <Search size={15} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('searchTransactions')}
              />
            </div>
            <select
              className="compact-select"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="all">{t('all')}</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {t(cat === 'other' ? 'otherCategory' : cat)}
                </option>
              ))}
            </select>
          </div>
        </div>
        {visible.length ? (
          <div className="expense-table">
            {visible.map((expense) => (
              <div className={`expense-row ${expense.status === 'voided' ? 'is-voided' : ''}`} key={expense.id}>
                <span className="activity-icon expense">
                  <ArrowDownRight size={17} />
                </span>
                <span className="activity-main">
                  <strong>{expense.description}</strong>
                  <small>
                    {formatDateTime(expense.createdAt)} ·{' '}
                    {t(expense.category === 'other' ? 'otherCategory' : expense.category)} ·{' '}
                    {expense.source === 'voice' ? t('voice') : t('manual')}
                  </small>
                </span>
                <span className="receipt-ref">{expense.receiptReference || expense.expenseDate}</span>
                <span className="activity-amount expense">−{formatMoney(expense.amount)}</span>
                <span>
                  {expense.status === 'completed' ? (
                    <button type="button" className="table-action" onClick={() => onVoid(expense.id)}>
                      {t('void')}
                    </button>
                  ) : (
                    <span className="status-pill muted">{t('voided')}</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Receipt} title={t('emptyExpenses')} detail={t('emptyExpensesDetail')} />
        )}
      </section>
    </>
  )
}

function TransactionTable({
  workspace,
  language = 'en',
  t,
  limit,
  includeVoided = false,
  onVoidSale,
}: {
  workspace: WorkspaceData
  language?: LanguageCode
  t: (key: string) => string
  limit?: number
  includeVoided?: boolean
  onVoidSale?: (id: string) => void
}) {
  const rows = [
    ...workspace.sales
      .filter((sale) => includeVoided || sale.status === 'completed')
      .map((sale) => ({
        id: sale.id,
        kind: 'sale' as const,
        date: sale.createdAt,
        description: sale.items.map((item) => localizeProductName(item.productName, language)).join(', '),
        amount: sale.total,
        method: sale.paymentMethod,
        customerName: sale.customerName,
        source: sale.source,
        status: sale.status,
      })),
    ...workspace.expenses
      .filter((expense) => includeVoided || expense.status === 'completed')
      .map((expense) => ({
        id: expense.id,
        kind: 'expense' as const,
        date: expense.createdAt,
        description: expense.description,
        amount: expense.amount,
        method: null,
        customerName: '',
        source: expense.source,
        status: expense.status,
      })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit ?? 100)

  if (!rows.length) {
    return <EmptyState icon={ClipboardList} title={t('noMatchingRecords')} detail={t('emptySalesDetail')} />
  }

  return (
    <div className="transaction-table">
      <div className="transaction-head">
        <span>{t('date')}</span>
        <span>{t('typeDescCol')}</span>
        <span>{t('amount')}</span>
        <span>{t('source')}</span>
        <span>{t('statusCol')}</span>
      </div>
      {rows.map((row) => (
        <div className={`transaction-row ${row.status === 'voided' ? 'is-voided' : ''}`} key={row.id}>
          <span className="date-cell">{formatDateTime(row.date)}</span>
          <span className="transaction-desc">
            <span className={`type-mark ${row.kind}`}>
              {row.kind === 'sale' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            </span>
            <span>
              <strong>{row.description}</strong>
              <small>
                {row.kind === 'sale' && row.method ? `${t(row.method)} · ` : ''}
                {row.customerName ? `${row.customerName} · ` : ''}
                {row.kind === 'sale' ? t('sale') : t('expense')}
              </small>
            </span>
          </span>
          <strong className={row.kind === 'sale' ? 'amount-positive' : 'amount-negative'}>
            {row.kind === 'sale' ? '+' : '−'}
            {formatMoney(row.amount)}
          </strong>
          <span className="source-tag">
            {row.source === 'voice' ? <Mic size={12} /> : <Edit3 size={12} />}
            {row.source === 'voice' ? t('voice') : t('manual')}
          </span>
          <span className="row-status">
            <span className={`status-pill ${row.status === 'voided' ? 'muted' : ''}`}>
              {row.status === 'completed' ? t('completed') : t('voided')}
            </span>
            {row.kind === 'sale' && row.status === 'completed' && onVoidSale && (
              <button type="button" className="table-action" onClick={() => onVoidSale(row.id)}>
                {t('void')}
              </button>
            )}
          </span>
        </div>
      ))}
    </div>
  )
}

function SettingsView({
  mode,
  workspace,
  language,
  t,
  onLanguage,
  voiceConsent,
  onVoiceConsent,
  onReset,
  onSwitchMode,
  onOpenGuide,
}: {
  mode: DataMode
  workspace: WorkspaceData
  language: LanguageCode
  t: (key: string) => string
  onLanguage: (language: LanguageCode) => void
  voiceConsent: boolean
  onVoiceConsent: (value: boolean) => void
  onReset: () => void
  onSwitchMode: (mode: DataMode) => void
  onOpenGuide: () => void
}) {
  return (
    <>
      <PageHeader eyebrow="CONTROL CENTRE" title={t('settingsTitle')} subtitle={t('simpleWords')} />
      <div className="settings-layout">
        <div className="settings-main">
          <section className="panel settings-card">
            <div className="settings-heading">
              <span className="settings-icon">
                <Globe2 size={18} />
              </span>
              <div>
                <h2>{t('language')}</h2>
                <p>{t('chooseLanguage')}</p>
              </div>
            </div>
            <div className="language-grid">
              {languages.map((item) => (
                <button
                  type="button"
                  key={item.code}
                  className={language === item.code ? 'active' : ''}
                  onClick={() => onLanguage(item.code)}
                >
                  <strong>{item.native}</strong>
                  <small>{item.english}</small>
                  {language === item.code && <Check size={15} />}
                </button>
              ))}
            </div>
          </section>

          <section className="panel settings-card">
            <div className="settings-heading">
              <span className="settings-icon orange">
                <Mic size={18} />
              </span>
              <div>
                <h2>{t('voiceConsent')}</h2>
                <p>{t('voiceConsentDetail')}</p>
              </div>
              <button
                type="button"
                className={`toggle ${voiceConsent ? 'on' : ''}`}
                onClick={() => onVoiceConsent(!voiceConsent)}
                aria-pressed={voiceConsent}
                aria-label={t('voiceConsent')}
              >
                <span />
              </button>
            </div>
            <div className="privacy-note">
              <ShieldIcon />
              <p>{t('privacyCopy')}</p>
            </div>
          </section>

          <section className="panel settings-card danger-card">
            <div className="settings-heading">
              <span className="settings-icon red">
                <RotateCcw size={18} />
              </span>
              <div>
                <h2>{t('dataControls')}</h2>
                <p>
                  {mode === 'demo'
                    ? 'Reset the sample business workspace to its starting point, or export a backup anytime.'
                    : 'Export your shop records as JSON/CSV or reset your local workspace.'}
                </p>
              </div>
            </div>
            <div className="data-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  downloadFile(
                    `dukaandost-${mode}-${today()}.json`,
                    exportWorkspaceJson(workspace),
                    'application/json',
                  )
                }
              >
                <Download size={15} /> {t('exportBackup')}
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  downloadFile(`dukaandost-ledger-${mode}-${today()}.csv`, exportLedgerCsv(workspace), 'text/csv')
                }
              >
                <Download size={15} /> {t('exportCsv')}
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => onSwitchMode(mode === 'demo' ? 'mine' : 'demo')}
              >
                {mode === 'demo' ? t('switchToMine') : t('switchToDemo')}
              </button>
              <button type="button" className="danger-button" onClick={onReset}>
                <Trash2 size={15} /> {mode === 'demo' ? t('resetDemo') : t('resetMyData')}
              </button>
            </div>
          </section>
        </div>

        <aside className="settings-aside">
          <div className="privacy-card">
            <span className="privacy-seal">
              <ShieldIcon />
            </span>
            <span className="section-kicker">PRIVACY BY DESIGN</span>
            <h3>{t('youAreSafe')}</h3>
            <p>{t('privacyCopy')}</p>
            <div className="privacy-points">
              <span>
                <Check size={14} /> No raw voice recordings stored
              </span>
              <span>
                <Check size={14} /> No payment credentials collected
              </span>
              <span>
                <Check size={14} /> Confirmation before every write
              </span>
            </div>
          </div>
          <div className="panel about-card">
            <span className="section-kicker">DUKAANDOST</span>
            <h3>Your Business. Your Voice. Your Dost.</h3>
            <p>Scalar Hackathon Round 2 · Local-first edition</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <Database size={14} /> <span style={{ fontSize: 11, color: '#64748b' }}>{t('privacyActive')}</span>
            </div>
            <button type="button" className="text-button" style={{ marginTop: 14, padding: 0 }} onClick={onOpenGuide}>
              Open 3-minute demo guide <ArrowUpRight size={13} />
            </button>
          </div>
        </aside>
      </div>
    </>
  )
}

function ShieldIcon() {
  return (
    <span className="shield-icon">
      <Check size={16} />
    </span>
  )
}

export default App
