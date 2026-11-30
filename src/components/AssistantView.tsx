import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Check,
  Edit3,
  Mic,
  MicOff,
  Plus,
  Receipt,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { answerAdvancedQuery, intelligentFallbackReply } from '../lib/dostBrain'
import { languages } from '../lib/i18n'
import { checkTextMatchesSelectedLanguage, localizeProductName } from '../lib/productDisplay'
import { findBestProductMatch, formatMoney, seededProductSaleItem } from '../lib/storage'
import { buildCommandFromFields, GuidedActionBuilder } from './GuidedActionBuilder'
import type {
  AssistantPhase,
  ConversationContext,
  DataMode,
  ExpenseCategory,
  LanguageCode,
  ParsedVoiceCommand,
  PaymentMethod,
  Product,
  RecordSource,
  SaleItem,
  WorkspaceData,
} from '../lib/types'
import {
  browserSpeechSupported,
  createSpeechRecognition,
  FIELD_SEQUENCE_BY_ACTION,
  getDirectStepQuestion,
  getGuidedLangPack,
  getStructuredTemplates,
  getStructuredUiCopy,
  getWrongLanguageWarning,
  isSkipAnswer,
  parseCommandList,
  probeMicrophoneAccess,
  speakText,
  speechSynthesisSupported,
  stopSpeaking,
} from '../lib/voice'
import type { GuidedActionId, WizardFieldKey } from '../lib/voice'

type ChatMessage = {
  id: string
  sender: 'user' | 'dost'
  text: string
  tone?: 'normal' | 'success' | 'warning' | 'error'
  suggestedView?: ViewTarget
  timestamp: string
}

type ViewTarget = 'overview' | 'sales' | 'inventory' | 'expenses' | 'customers' | 'assistant' | 'settings'

interface AssistantViewProps {
  workspace: WorkspaceData
  mode: DataMode
  language: LanguageCode
  onChangeLanguage: (lang: LanguageCode) => void
  onChangeMode: (mode: DataMode) => void
  onExportData: (format: 'json' | 'csv') => void
  voiceConsent: boolean
  onEnableVoiceConsent?: () => void
  autoSpeak: boolean
  onToggleAutoSpeak: (next: boolean) => void
  initialPrompt?: string
  onConsumeInitialPrompt?: () => void
  t: (key: string) => string
  onSale: (input: {
    items: SaleItem[]
    discount: number
    paymentMethod: PaymentMethod
    customerId?: string | null
    customerName?: string
    source: RecordSource
    saleDate?: string
    note?: string
  }) => { ok: boolean; id?: string; error?: string }
  onExpense: (input: {
    expenseDate: string
    amount: number
    category: ExpenseCategory | string
    description: string
    receiptReference: string
    source: RecordSource
  }) => { ok: boolean; id?: string; error?: string }
  onStock: (input: { productId: string; quantity: number; reason: string; source: 'manual' | 'voice' }) => boolean
  onCreateProduct: (input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => boolean
  onCreateCustomer: (input: { id?: string; name: string; phone?: string; note?: string }) => boolean
  onCreditPayment: (input: {
    customerId?: string
    customerName?: string
    amount: number
    method: Exclude<PaymentMethod, 'credit'>
    paymentDate?: string
    note?: string
    source: RecordSource
  }) => boolean
  onUndoLast: (target: { type: 'sale' | 'expense' | 'credit_payment'; id: string }) => boolean
  onNavigate: (view: ViewTarget) => void
}

const initialContext: ConversationContext = {
  lastIntent: null,
  lastProductName: '',
  lastProductId: null,
  lastCustomerName: '',
  lastPeriodKey: 'today',
  pendingDraft: null,
  lastSavedRecord: null,
}

const writeIntents = new Set([
  'add_sale',
  'add_expense',
  'add_inventory',
  'create_product',
  'update_product',
  'create_customer',
  'add_credit_payment',
  'undo_last',
])

const appControlIntents = new Set(['navigate_view', 'switch_language', 'switch_mode', 'export_data'])

type WizardState = {
  actionId: GuidedActionId
  fieldSequence: WizardFieldKey[]
  currentFieldIndex: number
  collectedValues: Record<string, string>
}

const OPTIONAL_WIZARD_FIELDS = new Set<WizardFieldKey>(['cost', 'note', 'customer', 'phone'])

const isCancelSpeech = (raw: string): boolean =>
  /^(cancel|stop|exit|quit|abort|రద్దు|ఆపు|रद्द|बंद|रोको|रुको|थांबा|বাতিল|ரத்து|ರದ್ದು|રદ)$/i.test(raw.trim())

const mapControlSubChoice = (raw: string): 'open' | 'language' | 'mode' | 'undo' | null => {
  const s = raw.trim().toLowerCase()
  if (/^(open|view|go|navigate|తెరువు|చూడు|खोलें|खोलो|जाएं|उघडा|খুলুন|திற|ತೆರೆ|ખોલો)/.test(s)) return 'open'
  if (/^(lang|language|భాష|भाषा|मराठी|বাংলা|தமிழ்|ಕನ್ನಡ|ગુજરાતી)/.test(s)) return 'language'
  if (/^(mode|workspace|మోడ్|मोड|ডেমো|டெமோ)/.test(s)) return 'mode'
  if (/^(undo|reverse|last|రద్దు|వెనక్కి|वापस|रद्द)/.test(s)) return 'undo'
  return null
}

export function AssistantView({
  workspace,
  mode,
  language,
  onChangeLanguage,
  onChangeMode,
  onExportData,
  voiceConsent,
  onEnableVoiceConsent,
  autoSpeak,
  onToggleAutoSpeak,
  initialPrompt,
  onConsumeInitialPrompt,
  t,
  onSale,
  onExpense,
  onStock,
  onCreateProduct,
  onCreateCustomer,
  onCreditPayment,
  onUndoLast,
  onNavigate,
}: AssistantViewProps) {
  const [text, setText] = useState('')
  const [interimText, setInterimText] = useState('')
  const [phase, setPhase] = useState<AssistantPhase>('idle')
  const [micStage, setMicStage] = useState<'started' | 'audio' | 'speech' | null>(null)
  const [micProbeMessage, setMicProbeMessage] = useState('')
  const [queue, setQueue] = useState<ParsedVoiceCommand[]>([])
  const [editingDraft, setEditingDraft] = useState(false)
  const [autoSave, setAutoSave] = useState(false)
  const [autoFinishMs, setAutoFinishMs] = useState<number | null>(null)
  const [selectedActionId, setSelectedActionId] = useState<GuidedActionId>('sale')
  const [guidedValues, setGuidedValues] = useState<Record<string, string>>({})
  const [voicePrompt, setVoicePrompt] = useState('')
  const [wizardState, setWizardState] = useState<WizardState | null>(null)
  const wizardStateRef = useRef<WizardState | null>(null)
  const updateWizardState = (next: WizardState | null) => {
    wizardStateRef.current = next
    setWizardState(next)
  }
  const [speechError, setSpeechError] = useState('')
  const [context, setContext] = useState<ConversationContext>(initialContext)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const recognitionRef = useRef<ReturnType<typeof createSpeechRecognition> | null>(null)
  const micSessionRef = useRef(0)
  const voiceContinueTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cmdInputRef = useRef<HTMLTextAreaElement | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const speechAvailable = browserSpeechSupported()
  const ttsAvailable = speechSynthesisSupported()
  const selectedLanguage = languages.find((item) => item.code === language) ?? languages[0]

  const clearVoiceContinueTimer = () => {
    if (voiceContinueTimerRef.current !== null) {
      clearTimeout(voiceContinueTimerRef.current)
      voiceContinueTimerRef.current = null
    }
  }

  useEffect(() => {
    updateWizardState(null)
    setVoicePrompt('')
  }, [language])

  useEffect(() => {
    return () => {
      micSessionRef.current += 1
      clearVoiceContinueTimer()
      recognitionRef.current?.abort?.()
      stopSpeaking()
    }
  }, [])

  useEffect(() => {
    if (initialPrompt?.trim()) {
      processInput(initialPrompt)
      onConsumeInitialPrompt?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages])

  const activeDraft = queue[0] ?? null

  const pushMessage = (
    sender: 'user' | 'dost',
    msgText: string,
    tone: ChatMessage['tone'] = 'normal',
    suggestedView?: ViewTarget,
  ) => {
    const entry: ChatMessage = {
      id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
      sender,
      text: msgText,
      tone,
      suggestedView,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages((prev) => [...prev.slice(-18), entry])
    if (sender === 'dost' && autoSpeak && ttsAvailable) {
      speakText(msgText, selectedLanguage.speech)
    }
  }

  const executeAppControl = (cmd: ParsedVoiceCommand): boolean => {
    if (cmd.intent === 'navigate_view' && cmd.targetView) {
      pushMessage('dost', `Opening ${cmd.targetView}…`, 'success')
      setPhase('completed')
      onNavigate(cmd.targetView)
      return true
    }
    if (cmd.intent === 'switch_language' && cmd.targetLanguage) {
      const meta = languages.find((l) => l.code === cmd.targetLanguage)
      onChangeLanguage(cmd.targetLanguage)
      pushMessage('dost', `Language switched to ${meta?.native ?? cmd.targetLanguage}.`, 'success')
      setPhase('completed')
      return true
    }
    if (cmd.intent === 'switch_mode' && cmd.targetMode) {
      onChangeMode(cmd.targetMode)
      pushMessage(
        'dost',
        `Switched to ${cmd.targetMode === 'demo' ? 'Demo workspace' : 'My shop workspace'}.`,
        'success',
      )
      setPhase('completed')
      return true
    }
    if (cmd.intent === 'export_data') {
      const fmt = cmd.exportFormat ?? 'csv'
      onExportData(fmt)
      pushMessage('dost', `Downloaded your shop ${fmt.toUpperCase()} export.`, 'success')
      setPhase('completed')
      return true
    }
    return false
  }

  const processInput = (rawText: string, inputOpts?: { fromVoice?: boolean; fromWizardComplete?: boolean }) => {
    const trimmed = rawText.trim()
    if (!trimmed) return
    clearVoiceContinueTimer()
    setInterimText('')
    setPhase('processing')
    if (!inputOpts?.fromWizardComplete) {
      pushMessage('user', trimmed)
    }

    const parsedList = parseCommandList(trimmed, {
      products: workspace.products,
      language,
      context,
      hasWaitingConfirmation: queue.length > 0,
    })

    const first = parsedList[0]
    if (!first) {
      setPhase('failed')
      pushMessage('dost', 'I did not catch any command. Please speak or type what happened.', 'warning')
      return
    }

    // 0. Voice Confirmation / Cancellation when a draft is waiting
    if (first.intent === 'confirm_action' && queue.length > 0) {
      setText('')
      confirmActiveDraft()
      return
    }
    if (first.intent === 'cancel_action' && queue.length > 0) {
      setText('')
      cancelDraft()
      return
    }

    // 1. Immediate App Controls (navigation, language, workspace mode, export)
    if (parsedList.length === 1 && appControlIntents.has(first.intent)) {
      if (executeAppControl(first)) {
        setText('')
        return
      }
    }

    // 2. Structured-format fallback / guide prompt when intent is unknown
    if (parsedList.length === 1 && first.intent === 'unknown') {
      const pack = getGuidedLangPack(language)
      setQueue([])
      setContext((prev) => ({ ...prev, pendingDraft: null }))
      setPhase('failed')
      pushMessage('dost', `${pack.askActionPrompt}\n\n${intelligentFallbackReply(trimmed, workspace, language).text}`, 'warning')
      setText('')
      return
    }

    // 3. Guided clarification needed before executing action (prompts for all relevant fields in any order)
    if (first.missing.length > 0) {
      const syncActionMap: Partial<Record<ParsedVoiceCommand['intent'], GuidedActionId>> = {
        add_sale: 'sale',
        add_expense: 'expense',
        create_product: 'new_item',
        add_inventory: 'stock',
        update_product: 'update_price',
        create_customer: 'customer',
        add_credit_payment: 'repayment',
        choose_check_option: 'check',
        choose_control_option: 'control',
        navigate_view: 'control',
        switch_language: 'control',
        switch_mode: 'control',
      }
      const nextAction = syncActionMap[first.intent]
      const prefilledValues: Record<string, string> = {
        item: first.productName || '',
        qty: first.quantity !== null ? String(first.quantity) : '',
        price: first.sellingPrice !== null ? String(first.sellingPrice) : first.amount !== null ? String(first.amount) : '',
        cost: first.purchaseCost !== null ? String(first.purchaseCost) : '',
        amount: first.amount !== null ? String(first.amount) : '',
        category: first.category && first.category !== 'other' ? first.category : '',
        payment: first.paymentMethod ?? '',
        customer: first.customerName || '',
        name: first.customerName || '',
        phone: first.customerPhone ?? '',
        note: first.note || '',
        controlSub:
          first.intent === 'navigate_view'
            ? 'open'
            : first.intent === 'switch_language'
              ? 'language'
              : first.intent === 'switch_mode'
                ? 'mode'
                : '',
      }
      if (nextAction) {
        setSelectedActionId(nextAction)
        setGuidedValues(prefilledValues)
      }

      // Step-by-step voice wizard: ask one field at a time in the selected language
      if (inputOpts?.fromVoice && !inputOpts?.fromWizardComplete && nextAction) {
        let seq: WizardFieldKey[] = [...FIELD_SEQUENCE_BY_ACTION[nextAction]]
        if (nextAction === 'control' && prefilledValues.controlSub) {
          if (prefilledValues.controlSub === 'open') seq = ['controlSub', 'view']
          else if (prefilledValues.controlSub === 'language') seq = ['controlSub', 'lang']
          else if (prefilledValues.controlSub === 'mode') seq = ['controlSub', 'mode']
        }
        const firstIdx = seq.findIndex((f) => !prefilledValues[f]?.trim())
        if (firstIdx !== -1) {
          const stepQuestion = getDirectStepQuestion(nextAction, seq[firstIdx], language, true)
          updateWizardState({
            actionId: nextAction,
            fieldSequence: seq,
            currentFieldIndex: firstIdx,
            collectedValues: prefilledValues,
          })
          setQueue([])
          setContext((prev) => ({
            ...prev,
            pendingDraft: null,
            lastIntent: first.intent,
            lastProductName: first.productName || prev.lastProductName,
            lastProductId: first.matchedProductId ?? prev.lastProductId,
          }))
          setVoicePrompt(stepQuestion)
          setPhase('clarification')
          pushMessage('dost', stepQuestion, 'normal')
          setText('')
          clearVoiceContinueTimer()
          voiceContinueTimerRef.current = setTimeout(() => {
            voiceContinueTimerRef.current = null
            startListeningRef.current?.({ fromFollowUp: true, promptOverride: stepQuestion })
          }, 180)
          return
        }
      }

      setQueue([])
      setContext((prev) => ({
        ...prev,
        pendingDraft: first,
        lastIntent: first.intent,
        lastProductName: first.productName || prev.lastProductName,
        lastProductId: first.matchedProductId ?? prev.lastProductId,
      }))
      setVoicePrompt(first.clarificationQuestion)
      setPhase('clarification')
      pushMessage('dost', first.clarificationQuestion, 'warning')
      setText('')
      if (inputOpts?.fromVoice) {
        clearVoiceContinueTimer()
        voiceContinueTimerRef.current = setTimeout(() => {
          voiceContinueTimerRef.current = null
          startListeningRef.current?.({ fromFollowUp: true, promptOverride: first.clarificationQuestion })
        }, 180)
      }
      return
    }

    // 4. Immediate read-only queries & site help
    if (parsedList.length === 1 && !writeIntents.has(first.intent) && first.intent !== 'unknown') {
      const answer = answerAdvancedQuery(first, workspace, language)
      setContext((prev) => ({
        ...prev,
        lastIntent: first.intent,
        lastProductName: first.productName || prev.lastProductName,
        lastProductId: first.matchedProductId ?? prev.lastProductId,
        lastCustomerName: first.customerName || prev.lastCustomerName,
        lastPeriodKey: first.periodKey,
        pendingDraft: null,
      }))
      setQueue([])
      setPhase('completed')
      pushMessage('dost', answer, 'success')
      setText('')
      return
    }

    if (first.intent === 'undo_last') {
      if (!context.lastSavedRecord) {
        setPhase('failed')
        pushMessage('dost', 'There is no recent voice transaction in this session to undo.', 'warning')
        return
      }
      setQueue([first])
      setPhase('confirming')
      pushMessage('dost', `Ready to void: ${context.lastSavedRecord.summary}. Tap Confirm to reverse it.`, 'normal')
      setText('')
      return
    }

    // 5. Write intents -> Preview & confirm (or auto-save if hands-free toggle is enabled and high-confidence)
    if (autoSave && parsedList.length === 1 && first.confidence >= 0.85) {
      setText('')
      executeDraft(first, [])
      return
    }
    setQueue(parsedList)
    setEditingDraft(false)
    setContext((prev) => ({
      ...prev,
      pendingDraft: null,
      lastIntent: first.intent,
      lastProductName: first.productName || prev.lastProductName,
      lastProductId: first.matchedProductId ?? prev.lastProductId,
      lastCustomerName: first.customerName || prev.lastCustomerName,
    }))
    setPhase('confirming')
    pushMessage(
      'dost',
      parsedList.length > 1
        ? `I understood ${parsedList.length} actions. Please review and confirm each one below.`
        : `${first.explanation} Say “Yes / Confirm” or tap Confirm to save.`,
      'normal',
    )
    setText('')
  }

  const processWizardAnswer = (rawTranscript: string) => {
    const ws = wizardStateRef.current
    if (!ws) {
      processInputRef.current(rawTranscript, { fromVoice: true })
      return
    }
    const trimmed = rawTranscript.trim()
    if (!trimmed) return

    clearVoiceContinueTimer()
    setInterimText('')
    pushMessage('user', trimmed)

    if (isCancelSpeech(trimmed)) {
      updateWizardState(null)
      setVoicePrompt('')
      setPhase('idle')
      pushMessage('dost', t('cancel'), 'normal')
      setText('')
      return
    }

    const fieldKey = ws.fieldSequence[ws.currentFieldIndex]
    const reopenSameField = (msg: string) => {
      setVoicePrompt(msg)
      setPhase('clarification')
      pushMessage('dost', msg, 'warning')
      setText('')
      clearVoiceContinueTimer()
      voiceContinueTimerRef.current = setTimeout(() => {
        voiceContinueTimerRef.current = null
        startListeningRef.current?.({ fromFollowUp: true, promptOverride: msg })
      }, 220)
    }

    const canSkip =
      OPTIONAL_WIZARD_FIELDS.has(fieldKey) ||
      (ws.actionId === 'sale' && fieldKey === 'price' && Boolean(ws.collectedValues.item?.trim()))

    let nextValues: Record<string, string> = { ...ws.collectedValues }
    let nextSequence: WizardFieldKey[] = [...ws.fieldSequence]

    if (isSkipAnswer(trimmed)) {
      if (!canSkip) {
        reopenSameField(getDirectStepQuestion(ws.actionId, fieldKey, language, false))
        return
      }
      nextValues[fieldKey] = ''
    } else {
      const langCheck = checkTextMatchesSelectedLanguage(trimmed, language)
      if (!langCheck.ok) {
        const warn = getWrongLanguageWarning(language)
        const sameQ = getDirectStepQuestion(ws.actionId, fieldKey, language, false)
        reopenSameField(`${warn}\n${sameQ}`)
        return
      }
      const normalizedVal = langCheck.normalized || trimmed
      nextValues[fieldKey] = normalizedVal
      if (fieldKey === 'view' || fieldKey === 'lang' || fieldKey === 'mode') {
        nextValues.controlVal = normalizedVal
      }
      if (ws.actionId === 'control' && fieldKey === 'controlSub') {
        const sub = mapControlSubChoice(normalizedVal)
        if (!sub) {
          reopenSameField(getDirectStepQuestion('control', 'controlSub', language, false))
          return
        }
        nextValues.controlSub = sub
        if (sub === 'open') nextSequence = ['controlSub', 'view']
        else if (sub === 'language') nextSequence = ['controlSub', 'lang']
        else if (sub === 'mode') nextSequence = ['controlSub', 'mode']
        else nextSequence = ['controlSub']
      }
    }

    setGuidedValues(nextValues)

    let nextIdx = ws.currentFieldIndex + 1
    while (nextIdx < nextSequence.length && Boolean(nextValues[nextSequence[nextIdx]]?.trim())) {
      nextIdx += 1
    }

    if (nextIdx < nextSequence.length) {
      const nextQuestion = getDirectStepQuestion(ws.actionId, nextSequence[nextIdx], language, false)
      updateWizardState({
        actionId: ws.actionId,
        fieldSequence: nextSequence,
        currentFieldIndex: nextIdx,
        collectedValues: nextValues,
      })
      setVoicePrompt(nextQuestion)
      setPhase('clarification')
      pushMessage('dost', nextQuestion, 'normal')
      setText('')
      clearVoiceContinueTimer()
      voiceContinueTimerRef.current = setTimeout(() => {
        voiceContinueTimerRef.current = null
        startListeningRef.current?.({ fromFollowUp: true, promptOverride: nextQuestion })
      }, 180)
      return
    }

    updateWizardState(null)
    setVoicePrompt('')
    setText('')
    const builtCmd = buildCommandFromFields(ws.actionId, nextValues)
    processInputRef.current(builtCmd, { fromVoice: true, fromWizardComplete: true })
  }

  const processInputRef = useRef(processInput)
  processInputRef.current = processInput
  const processWizardAnswerRef = useRef(processWizardAnswer)
  processWizardAnswerRef.current = processWizardAnswer
  const startListeningRef = useRef<((opts?: { fromFollowUp?: boolean; promptOverride?: string }) => void) | null>(null)

  const startListening = (opts?: { fromFollowUp?: boolean; promptOverride?: string }) => {
    clearVoiceContinueTimer()
    setSpeechError('')
    setMicProbeMessage('')
    setInterimText('')
    stopSpeaking()

    if (!voiceConsent) {
      setSpeechError('consent')
      setPhase('failed')
      return
    }
    if (!speechAvailable) {
      setSpeechError('unsupported')
      setPhase('failed')
      return
    }

    const pack = getGuidedLangPack(language)
    const ws = wizardStateRef.current
    const activeQuestion =
      opts?.promptOverride ??
      (ws
        ? getDirectStepQuestion(ws.actionId, ws.fieldSequence[ws.currentFieldIndex], language, false)
        : context.pendingDraft?.clarificationQuestion || pack.askActionPrompt)
    setVoicePrompt(activeQuestion)

    // Ask for the action in the chat thread right when turning on voice (unless continuing an existing guided prompt)
    if (!opts?.fromFollowUp && !context.pendingDraft && !ws) {
      setMessages((prev) => {
        if (prev.length > 0 && prev[prev.length - 1].sender === 'dost' && prev[prev.length - 1].text === activeQuestion) {
          return prev
        }
        const entry: ChatMessage = {
          id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
          sender: 'dost',
          text: activeQuestion,
          tone: 'normal',
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        }
        return [...prev.slice(-18), entry]
      })
    }

    // Abort any previous recognition instance cleanly before starting a fresh session
    const sessionId = ++micSessionRef.current
    try {
      recognitionRef.current?.abort?.()
    } catch {
      /* ignore teardown error */
    }

    const recognition = createSpeechRecognition(
      selectedLanguage.speech,
      (transcript) => {
        if (micSessionRef.current !== sessionId) return
        setInterimText('')
        setMicStage(null)
        setVoicePrompt('')
        setText(transcript)
        setPhase('processing')
        if (wizardStateRef.current) {
          processWizardAnswerRef.current(transcript)
        } else {
          processInputRef.current(transcript, { fromVoice: true })
        }
      },
      (message) => {
        if (micSessionRef.current !== sessionId) return
        setInterimText('')
        setMicStage(null)
        setVoicePrompt('')
        setSpeechError(message)
        setPhase('failed')
      },
      () => {
        if (micSessionRef.current !== sessionId) return
        setInterimText('')
        setMicStage(null)
        setPhase((current) => {
          if (current === 'listening' || current === 'processing') {
            setVoicePrompt('')
            return 'idle'
          }
          return current
        })
      },
      (live) => {
        if (micSessionRef.current !== sessionId) return
        setInterimText(live)
        setText(live)
      },
      (stage) => {
        if (micSessionRef.current !== sessionId) return
        setMicStage(stage)
      },
      { autoFinishMs },
    )
    if (!recognition) {
      setSpeechError('unsupported')
      setPhase('failed')
      return
    }
    recognitionRef.current = recognition
    setMicStage('started')
    setPhase('listening')
    try {
      recognition.start()
    } catch {
      setMicStage(null)
      setSpeechError('busy')
      setPhase('failed')
    }
  }
  startListeningRef.current = startListening

  const stopListening = () => {
    clearVoiceContinueTimer()
    const hasPartial = interimText.trim().length > 0
    try {
      recognitionRef.current?.stop()
    } catch {
      /* ignore stop error */
    }
    setMicStage(null)
    if (hasPartial) {
      setPhase('processing')
    } else {
      setInterimText('')
      setVoicePrompt('')
      setPhase('idle')
    }
  }

  const runMicCheck = async () => {
    setMicProbeMessage('Checking microphone permission and input hardware…')
    const result = await probeMicrophoneAccess()
    if (result.ok) {
      setMicProbeMessage(`Mic ready (${result.label}). Tap Speak again, or click Type / Win+H to dictate.`)
    } else {
      setMicProbeMessage(result.error ?? 'Microphone check failed.')
    }
  }

  const focusTypeOrDictation = () => {
    cmdInputRef.current?.focus()
  }

  const updateDraft = (patch: Partial<ParsedVoiceCommand>) => {
    setQueue((prev) => prev.map((item, idx) => (idx === 0 ? { ...item, ...patch, missing: [] } : item)))
  }

  const confirmActiveDraft = () => {
    if (!activeDraft || activeDraft.missing.length > 0) return
    executeDraft(activeDraft, queue.slice(1))
  }

  const executeDraft = (draftToSave: ParsedVoiceCommand, remainingQueue: ParsedVoiceCommand[]) => {
    let savedOk = false
    let errorMessage = ''
    let reply = ''
    let savedRecord: ConversationContext['lastSavedRecord'] = null

    if (draftToSave.intent === 'undo_last') {
      if (context.lastSavedRecord) {
        savedOk = onUndoLast({ type: context.lastSavedRecord.type, id: context.lastSavedRecord.id })
        reply = savedOk ? `Reversed: ${context.lastSavedRecord.summary}.` : 'Could not undo that record.'
      }
    } else if (draftToSave.intent === 'add_expense') {
      const res = onExpense({
        amount: draftToSave.amount ?? 0,
        category: draftToSave.category,
        description: draftToSave.rawSegment || `${draftToSave.category} expense`,
        expenseDate: draftToSave.date,
        receiptReference: '',
        source: 'voice',
      })
      savedOk = res.ok
      if (!res.ok && res.error) errorMessage = res.error
      if (savedOk && res.id) {
        savedRecord = {
          type: 'expense',
          id: res.id,
          summary: `${draftToSave.category} expense (${formatMoney(draftToSave.amount)})`,
        }
        reply =
          language === 'hi'
            ? `सहेजा गया! ${formatMoney(draftToSave.amount)} का ${draftToSave.category} खर्च दर्ज हो गया।`
            : language === 'te'
              ? `సేవ్ అయింది! ${formatMoney(draftToSave.amount)} ${draftToSave.category} ఖర్చు నమోదు చేయబడింది.`
              : `Recorded! Your ${draftToSave.category} expense of ${formatMoney(draftToSave.amount)} has been saved.`
      }
    } else if (draftToSave.intent === 'create_product') {
      const name = draftToSave.productName.trim()
      const price = draftToSave.sellingPrice ?? draftToSave.amount ?? 0
      const stock = draftToSave.quantity ?? 0
      if (!name) {
        setPhase('failed')
        pushMessage('dost', 'Please enter a product name before saving.', 'error')
        return
      }
      savedOk = onCreateProduct({
        name,
        category: 'General',
        sku: '',
        purchaseCost: draftToSave.purchaseCost,
        sellingPrice: price,
        stock,
        minimumStock: draftToSave.minimumStock ?? 5,
        archived: false,
      })
      if (savedOk) {
        const displayName = localizeProductName(name, language)
        reply =
          language === 'hi'
            ? `नया उत्पाद “${displayName}” (मूल्य ${formatMoney(price)}, स्टॉक ${stock}) इन्वेंटरी में जोड़ दिया गया!`
            : language === 'te'
              ? `కొత్త ఐటమ్ “${displayName}” (ధర ${formatMoney(price)}, స్టాక్ ${stock}) ఇన్వెంటరీలో చేర్చబడింది!`
              : `Added new item “${displayName}” to Inventory at ${formatMoney(price)} with ${stock} in stock!`
      }
    } else if (draftToSave.intent === 'update_product') {
      const match =
        (draftToSave.matchedProductId
          ? workspace.products.find((p) => p.id === draftToSave.matchedProductId && !p.archived)
          : undefined) ?? findBestProductMatch(workspace.products, draftToSave.productName)
      if (!match) {
        setPhase('failed')
        pushMessage('dost', `I could not find “${localizeProductName(draftToSave.productName, language)}” to update.`, 'error')
        return
      }
      const nextSelling = draftToSave.sellingPrice ?? match.sellingPrice
      const nextCost = draftToSave.purchaseCost !== null ? draftToSave.purchaseCost : match.purchaseCost
      savedOk = onCreateProduct({
        id: match.id,
        name: match.name,
        category: match.category,
        sku: match.sku,
        purchaseCost: nextCost,
        sellingPrice: nextSelling,
        stock: match.stock,
        minimumStock: match.minimumStock,
        archived: match.archived,
      })
      if (savedOk) {
        const displayName = localizeProductName(match.name, language)
        reply = `Updated ${displayName}: selling price ${formatMoney(nextSelling)}${nextCost !== null ? `, purchase cost ${formatMoney(nextCost)}` : ''}.`
      }
    } else if (draftToSave.intent === 'create_customer') {
      savedOk = onCreateCustomer({
        name: draftToSave.customerName,
        phone: draftToSave.customerPhone ?? '',
        note: 'Added via Voice Dost',
      })
      if (savedOk) {
        reply = `Added customer “${draftToSave.customerName}”${draftToSave.customerPhone ? ` (${draftToSave.customerPhone})` : ''} to Udhaar Khata.`
      }
    } else if (draftToSave.intent === 'add_inventory') {
      const match =
        (draftToSave.matchedProductId
          ? workspace.products.find((p) => p.id === draftToSave.matchedProductId && !p.archived)
          : undefined) ?? findBestProductMatch(workspace.products, draftToSave.productName)
      if (!match) {
        setQueue([
          {
            ...draftToSave,
            intent: 'create_product',
            sellingPrice: draftToSave.sellingPrice ?? 0,
            missing: [],
          },
          ...remainingQueue,
        ])
        setEditingDraft(true)
        setPhase('confirming')
        pushMessage(
          'dost',
          `“${localizeProductName(draftToSave.productName, language)}” isn’t in Inventory yet — set a selling price below to add it as a new item!`,
          'warning',
        )
        return
      }
      savedOk = onStock({
        productId: match.id,
        quantity: draftToSave.quantity ?? 0,
        reason: 'Voice stock update',
        source: 'voice',
      })
      if (savedOk) {
        const qty = draftToSave.quantity ?? 0
        reply = `Updated ${localizeProductName(match.name, language)}: ${qty >= 0 ? `added ${qty}` : `adjusted ${qty}`} units.`
      }
    } else if (draftToSave.intent === 'add_credit_payment') {
      savedOk = onCreditPayment({
        customerName: draftToSave.customerName,
        amount: draftToSave.amount ?? 0,
        method: draftToSave.paymentMethod && draftToSave.paymentMethod !== 'credit' ? draftToSave.paymentMethod : 'cash',
        paymentDate: draftToSave.date,
        note: 'Voice repayment',
        source: 'voice',
      })
      if (savedOk) {
        reply = `Recorded! Received ${formatMoney(draftToSave.amount)} repayment from ${draftToSave.customerName}.`
      }
    } else if (draftToSave.intent === 'add_sale') {
      const match =
        (draftToSave.matchedProductId
          ? workspace.products.find((p) => p.id === draftToSave.matchedProductId && !p.archived)
          : undefined) ?? findBestProductMatch(workspace.products, draftToSave.productName)
      const qty = draftToSave.quantity && draftToSave.quantity > 0 ? draftToSave.quantity : 1
      const total = draftToSave.amount ?? (match ? match.sellingPrice * qty : 0)
      const unitPrice = qty > 0 ? Math.round((total / qty) * 100) / 100 : total
      const item: SaleItem = match
        ? {
            ...seededProductSaleItem(match),
            quantity: qty,
            unitPrice,
            lineTotal: Math.round(total * 100) / 100,
          }
        : {
            productId: null,
            productName: draftToSave.productName || 'Quick counter sale',
            quantity: qty,
            unitPrice,
            unitCost: null,
            lineTotal: Math.round(total * 100) / 100,
          }

      const res = onSale({
        items: [item],
        discount: 0,
        paymentMethod: draftToSave.paymentMethod ?? 'cash',
        customerName: draftToSave.customerName,
        saleDate: draftToSave.date,
        source: 'voice',
        note: draftToSave.note,
      })
      savedOk = res.ok
      if (!res.ok && res.error) errorMessage = res.error
      if (savedOk && res.id) {
        const displayItem = localizeProductName(item.productName, language)
        savedRecord = { type: 'sale', id: res.id, summary: `${displayItem} (${formatMoney(total)})` }
        reply =
          language === 'hi'
            ? `दर्ज हो गया! ${displayItem} की ${formatMoney(total)} बिक्री सहेजी गई।`
            : language === 'te'
              ? `నమోదైంది! ${displayItem} అమ్మకం ${formatMoney(total)} సేవ్ చేయబడింది.`
              : `Recorded! You made ${formatMoney(total)} from ${qty > 1 || match ? `${qty} × ${displayItem}` : displayItem}.`
      }
    }

    if (!savedOk) {
      setPhase('failed')
      pushMessage('dost', errorMessage || 'That record could not be saved. Please check the values and try again.', 'error')
      return
    }

    setQueue(remainingQueue)
    setEditingDraft(false)
    if (savedRecord) {
      setContext((prev) => ({ ...prev, lastSavedRecord: savedRecord }))
    }
    pushMessage('dost', reply, 'success')
    setPhase(remainingQueue.length > 0 ? 'confirming' : 'completed')
  }

  const cancelDraft = () => {
    updateWizardState(null)
    setVoicePrompt('')
    setQueue([])
    setEditingDraft(false)
    setContext((prev) => ({ ...prev, pendingDraft: null }))
    setPhase('idle')
    pushMessage('dost', 'Cancelled — nothing was saved.', 'normal')
  }

  const phaseLabelMap: Record<AssistantPhase, string> = {
    idle: t('readyLabel'),
    listening: t('listening'),
    processing: t('processing'),
    clarification: t('clarificationNeeded'),
    confirming: t('waitingConfirm'),
    completed: t('actionCompleted'),
    failed: t('actionFailed'),
  }

  const templates = getStructuredTemplates(language)
  const formatCopy = getStructuredUiCopy(language)
  const quickExamples = formatCopy.quickExamples
  const activeTemplate = templates.find((tpl) => tpl.id === selectedActionId) ?? templates[0]

  const activeProducts = workspace.products.filter((p) => !p.archived)

  return (
    <>
      <div className="page-header">
        <div>
          <div className="eyebrow">FULL-SITE AI & VOICE COMPANION</div>
          <h1>{t('askDukaanDost')}</h1>
          <p>
            Knows your entire {mode === 'demo' ? 'Demo' : 'My Shop'} ledger ({activeProducts.length} products,{' '}
            {workspace.sales.filter((s) => s.status === 'completed').length} sales) and every feature of DukaanDost.
          </p>
        </div>
        <div className="page-header-action">
          <span className={`phase-pill phase-${phase}`}>
            <span className="phase-dot" /> {phaseLabelMap[phase]}
          </span>
          <button
            type="button"
            className={`ghost-button ${autoSave ? 'active-tts' : ''}`}
            onClick={() => setAutoSave((v) => !v)}
            aria-pressed={autoSave}
            title="Automatically save high-confidence spoken entries without extra confirmation tap"
          >
            <Check size={15} />
            Auto-save: {autoSave ? 'ON' : 'OFF'}
          </button>
          {ttsAvailable && (
            <button
              type="button"
              className={`ghost-button ${autoSpeak ? 'active-tts' : ''}`}
              onClick={() => {
                const next = !autoSpeak
                if (!next) stopSpeaking()
                onToggleAutoSpeak(next)
              }}
              aria-pressed={autoSpeak}
            >
              {autoSpeak ? <Volume2 size={15} /> : <VolumeX size={15} />}
              {t('autoSpeak')}
            </button>
          )}
        </div>
      </div>

      <div className="assistant-layout">
        <section className="assistant-hero panel">
          <div className="mic-lang-pills" role="group" aria-label="Speech recognition language">
            {languages.map((langMeta) => (
              <button
                type="button"
                key={langMeta.code}
                className={language === langMeta.code ? 'active' : ''}
                onClick={() => onChangeLanguage(langMeta.code)}
              >
                {langMeta.native}
              </button>
            ))}
          </div>

          <div className="assistant-orbit">
            <button
              type="button"
              className={`mic-orbit ${phase === 'listening' ? 'listening' : ''}`}
              onClick={phase === 'listening' ? stopListening : () => startListening()}
              aria-label={phase === 'listening' ? t('stopListening') : t('tapToSpeak')}
            >
              <div className="mic-core">{phase === 'listening' ? <MicOff size={34} /> : <Mic size={34} />}</div>
            </button>
          </div>

          <span className="section-kicker">
            {phase === 'listening'
              ? micStage === 'speech'
                ? `${t('listening')} · Hearing speech (${selectedLanguage.speech})`
                : micStage === 'audio'
                  ? `${t('listening')} · Mic active (${selectedLanguage.speech})`
                  : `${t('listening')} (${selectedLanguage.speech})`
              : `${selectedLanguage.native} · ${speechAvailable ? 'Live mic ready' : 'Use Win+H / text input'}`}
          </span>
          <h2 className="voice-hero-question">
            {phase === 'listening'
              ? interimText
                ? `“${interimText}”`
                : voicePrompt ||
                  (micStage === 'audio' || micStage === 'speech' ? 'Listening… speak naturally now.' : 'Opening microphone…')
              : phase === 'clarification' && voicePrompt
                ? voicePrompt
                : t('tapOrbPrompt')}
          </h2>
          <p>
            {phase === 'listening'
              ? autoFinishMs === null
                ? 'Listening continuously across pauses — finish your reply, then tap Stop.'
                : `Listening… will auto-submit after ${(autoFinishMs / 1000).toFixed(0)}s silence.`
              : t('heroHelpCopy')}
          </p>

          <button
            type="button"
            className={`listen-button ${phase === 'listening' ? 'stop' : ''}`}
            onClick={phase === 'listening' ? stopListening : () => startListening()}
          >
            {phase === 'listening' ? (
              <>
                <MicOff size={18} /> {t('stopListening')}
              </>
            ) : (
              <>
                <Mic size={18} /> {t('tapToSpeak')}
              </>
            )}
          </button>

          <div className="mic-finish-pills" role="group" aria-label="Speech finish mode">
            {[
              { label: 'Listen until Stop', value: null },
              { label: '3s pause', value: 3000 },
              { label: '5s pause', value: 5000 },
            ].map((opt) => (
              <button
                type="button"
                key={opt.label}
                className={autoFinishMs === opt.value ? 'active' : ''}
                onClick={() => setAutoFinishMs(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {(!speechAvailable || speechError) && (
            <div className="assistant-alert">
              <div>
                <AlertTriangle size={15} />{' '}
                {speechError === 'consent' ? (
                  'Browser speech is turned off in Settings.'
                ) : !speechAvailable || speechError === 'unsupported' ? (
                  'Live browser speech is unavailable in this browser/preview. Open in Google Chrome or press Win + H to dictate into the command box.'
                ) : speechError === 'permission' ? (
                  t('permissionDenied')
                ) : speechError === 'network' ? (
                  'Browser speech service failed (network/blocked in Edge/Brave/offline). Open in Google Chrome or press Win + H inside the command box!'
                ) : speechError === 'audio-capture' ? (
                  'No microphone audio received. Check your Windows microphone input & mute switch.'
                ) : speechError === 'no-speech' ? (
                  'No speech was detected — speak clearly close to the mic, or press Win + H inside the command box.'
                ) : speechError === 'busy' ? (
                  'Microphone was resetting — please tap Speak again now.'
                ) : speechError === 'aborted' ? (
                  'Voice capture paused — tap Speak again or press Win + H inside the command box.'
                ) : speechError === 'language-not-supported' ? (
                  'Browser speech does not support this regional pack — switched fallback or use Win + H inside the box.'
                ) : (
                  `Microphone unavailable (${speechError}). Check mic below or press Win + H inside the command box.`
                )}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                {speechError === 'consent' && onEnableVoiceConsent && (
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => {
                      onEnableVoiceConsent()
                      setSpeechError('')
                      setPhase('idle')
                    }}
                  >
                    Turn on Browser Speech
                  </button>
                )}
                <button type="button" className="ghost-button" onClick={runMicCheck}>
                  Check Microphone
                </button>
                <button type="button" className="ghost-button" onClick={focusTypeOrDictation}>
                  Dictate (Win + H) / Type
                </button>
              </div>
              {micProbeMessage && (
                <div style={{ marginTop: '6px', fontSize: '0.85em', opacity: 0.9 }}>{micProbeMessage}</div>
              )}
            </div>
          )}
        </section>

        <section className="panel command-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">LIVE CONVERSATION</span>
              <h2>{t('typeCommand')}</h2>
            </div>
            <BookOpen size={18} className="panel-icon" />
          </div>

          <GuidedActionBuilder
            actionId={selectedActionId}
            onSelectAction={(id) => {
              setSelectedActionId(id)
              setGuidedValues({})
            }}
            language={language}
            formatCopy={formatCopy}
            templates={templates}
            values={guidedValues}
            onChangeValues={(patch) => setGuidedValues((prev) => ({ ...prev, ...patch }))}
            onSubmitCommand={(cmd) => {
              setText(cmd)
              processInput(cmd)
            }}
            onStartGuidedVoice={(promptText) => {
              const seedCommandMap: Record<GuidedActionId, string> = {
                sale: 'action sale',
                expense: 'action expense',
                new_item: 'action new item',
                stock: 'action stock',
                update_price: 'action price',
                customer: 'action customer',
                repayment: 'action Udar',
                check: 'action check',
                control: 'action control',
              }
              const seedCmd = seedCommandMap[selectedActionId]
              const seedParsed = parseCommandList(seedCmd, { products: workspace.products, language })[0]
              if (seedParsed) {
                setContext((prev) => ({ ...prev, pendingDraft: seedParsed }))
              }
              pushMessage('dost', promptText, 'normal')
              startListening({ fromFollowUp: true, promptOverride: promptText })
            }}
            onClearFields={() => setGuidedValues({})}
            products={workspace.products}
          />

          <div className="chat-thread" aria-live="polite">
            {messages.length === 0 ? (
              <div className="chat-bubble dost tone-normal">
                <div className="chat-meta">
                  <strong>DukaanDost</strong>
                  <span>{formatCopy.welcomeBadge}</span>
                </div>
                <p>{formatCopy.welcomeBody}</p>
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className={`chat-bubble ${msg.sender} tone-${msg.tone ?? 'normal'}`}>
                  <div className="chat-meta">
                    <strong>{msg.sender === 'user' ? 'You' : 'DukaanDost'}</strong>
                    <span>{msg.timestamp}</span>
                    {msg.sender === 'dost' && ttsAvailable && (
                      <button
                        type="button"
                        className="speak-mini"
                        onClick={() => speakText(msg.text, selectedLanguage.speech)}
                        aria-label={t('speakReply')}
                      >
                        <Volume2 size={12} />
                      </button>
                    )}
                  </div>
                  <p style={{ whiteSpace: 'pre-line' }}>{msg.text}</p>
                  {msg.suggestedView && (
                    <button
                      type="button"
                      className="chat-nav-btn"
                      onClick={() => onNavigate(msg.suggestedView!)}
                    >
                      Open {msg.suggestedView} <ArrowUpRight size={12} />
                    </button>
                  )}
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              processInput(text)
            }}
          >
            <textarea
              ref={cmdInputRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  processInput(text)
                }
              }}
              placeholder={templates[0].example}
              rows={3}
            />
            <div className="command-actions">
              <span className="command-hint">
                <Sparkles size={14} /> {formatCopy.formatPrefix} <code>{activeTemplate.syntax}</code>
              </span>
              <button className="primary-button" type="submit">
                <Send size={15} /> {t('processCommand')}
              </button>
            </div>
          </form>

          <div className="example-chips">
            {quickExamples.map((sample) => (
              <button
                type="button"
                key={sample}
                onClick={() => {
                  setText(sample)
                  processInput(sample)
                }}
              >
                {sample}
              </button>
            ))}
          </div>
        </section>
      </div>

      {activeDraft && (
        <section className="panel command-result">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">
                {queue.length > 1 ? `ACTION 1 OF ${queue.length} · READY TO REVIEW` : 'READY TO REVIEW'}
              </span>
              <h2>{t('commandPreview')}</h2>
            </div>
            <div className="preview-badges">
              <span className="confidence-chip">{Math.round(activeDraft.confidence * 100)}% match</span>
              <button type="button" className="ghost-button" onClick={() => setEditingDraft((v) => !v)}>
                <Edit3 size={14} /> {t('editText')}
              </button>
            </div>
          </div>

          <div className="preview-card">
            <div className="preview-intent">
              <span className="preview-icon">
                {activeDraft.intent === 'create_product' ? <Plus size={18} /> : <Sparkles size={18} />}
              </span>
              <span>
                <small>{t('intent')}</small>
                <strong>{intentLabel(activeDraft.intent, t)}</strong>
              </span>
            </div>
            <p>{activeDraft.explanation}</p>

            {!editingDraft ? (
              <div className="extracted-grid">
                {activeDraft.amount !== null && (
                  <span>
                    <small>{t('amount')}</small>
                    <strong>{formatMoney(activeDraft.amount)}</strong>
                  </span>
                )}
                {activeDraft.sellingPrice !== null && (
                  <span>
                    <small>{t('sellingPrice')}</small>
                    <strong>{formatMoney(activeDraft.sellingPrice)}</strong>
                  </span>
                )}
                {activeDraft.purchaseCost !== null && (
                  <span>
                    <small>{t('purchaseCost')}</small>
                    <strong>{formatMoney(activeDraft.purchaseCost)}</strong>
                  </span>
                )}
                {activeDraft.quantity !== null && (
                  <span>
                    <small>{activeDraft.intent === 'create_product' ? t('stock') : t('quantity')}</small>
                    <strong>{activeDraft.quantity}</strong>
                  </span>
                )}
                {activeDraft.productName && (
                  <span>
                    <small>{t('product')}</small>
                    <strong>{localizeProductName(activeDraft.productName, language)}</strong>
                  </span>
                )}
                {activeDraft.intent === 'add_expense' && (
                  <span>
                    <small>{t('category')}</small>
                    <strong>{activeDraft.category}</strong>
                  </span>
                )}
                {activeDraft.paymentMethod && (
                  <span>
                    <small>{t('paymentMethod')}</small>
                    <strong>{t(activeDraft.paymentMethod)}</strong>
                  </span>
                )}
                {activeDraft.customerName && (
                  <span>
                    <small>{t('customerName')}</small>
                    <strong>{activeDraft.customerName}</strong>
                  </span>
                )}
                {activeDraft.customerPhone && (
                  <span>
                    <small>Phone</small>
                    <strong>{activeDraft.customerPhone}</strong>
                  </span>
                )}
                <span>
                  <small>{t('date')}</small>
                  <strong>{activeDraft.date}</strong>
                </span>
              </div>
            ) : (
              <div className="form-grid" style={{ marginTop: 14 }}>
                {(activeDraft.intent === 'add_sale' ||
                  activeDraft.intent === 'add_expense' ||
                  activeDraft.intent === 'add_credit_payment') && (
                  <div className="field">
                    <label>{t('amount')}</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={activeDraft.amount ?? ''}
                      onChange={(e) => updateDraft({ amount: Number(e.target.value) })}
                    />
                  </div>
                )}
                {(activeDraft.intent === 'create_product' || activeDraft.intent === 'update_product') && (
                  <>
                    <div className="field">
                      <label>{t('product')}</label>
                      <input
                        value={activeDraft.productName}
                        onChange={(e) => updateDraft({ productName: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>{t('sellingPrice')}</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={activeDraft.sellingPrice ?? ''}
                        onChange={(e) => updateDraft({ sellingPrice: Number(e.target.value) })}
                      />
                    </div>
                    <div className="field">
                      <label>{t('purchaseCost')}</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={activeDraft.purchaseCost ?? ''}
                        onChange={(e) =>
                          updateDraft({ purchaseCost: e.target.value === '' ? null : Number(e.target.value) })
                        }
                        placeholder="Optional"
                      />
                    </div>
                    {activeDraft.intent === 'create_product' && (
                      <div className="field">
                        <label>{t('stock')}</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={activeDraft.quantity ?? 0}
                          onChange={(e) => updateDraft({ quantity: Number(e.target.value) })}
                        />
                      </div>
                    )}
                  </>
                )}
                {(activeDraft.intent === 'add_sale' || activeDraft.intent === 'add_inventory') && (
                  <>
                    <div className="field">
                      <label>{t('product')}</label>
                      <select
                        value={activeDraft.matchedProductId ?? ''}
                        onChange={(e) => {
                          const p = activeProducts.find((item) => item.id === e.target.value)
                          updateDraft({
                            matchedProductId: p ? p.id : null,
                            productName: p ? p.name : activeDraft.productName,
                          })
                        }}
                      >
                        <option value="">
                          {(activeDraft.productName ? localizeProductName(activeDraft.productName, language) : '') ||
                            localizeProductName('Quick counter sale', language)}
                        </option>
                        {activeProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {localizeProductName(p.name, language)} ({p.stock} left)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>{t('quantity')}</label>
                      <input
                        type="number"
                        step="0.01"
                        value={activeDraft.quantity ?? 1}
                        onChange={(e) => updateDraft({ quantity: Number(e.target.value) })}
                      />
                    </div>
                  </>
                )}
                {activeDraft.intent === 'add_sale' && (
                  <div className="field">
                    <label>{t('paymentMethod')}</label>
                    <select
                      value={activeDraft.paymentMethod ?? 'cash'}
                      onChange={(e) => updateDraft({ paymentMethod: e.target.value as PaymentMethod })}
                    >
                      <option value="cash">{t('cash')}</option>
                      <option value="upi">{t('upi')}</option>
                      <option value="card">{t('card')}</option>
                      <option value="credit">{t('credit')}</option>
                      <option value="other">{t('other')}</option>
                    </select>
                  </div>
                )}
                {(activeDraft.paymentMethod === 'credit' ||
                  activeDraft.intent === 'add_credit_payment' ||
                  activeDraft.intent === 'create_customer') && (
                  <div className="field">
                    <label>{t('customerName')}</label>
                    <input
                      value={activeDraft.customerName}
                      onChange={(e) => updateDraft({ customerName: e.target.value })}
                      placeholder="Customer name"
                    />
                  </div>
                )}
                {activeDraft.intent === 'add_expense' && (
                  <div className="field">
                    <label>{t('category')}</label>
                    <input
                      value={activeDraft.category}
                      onChange={(e) => updateDraft({ category: e.target.value })}
                    />
                  </div>
                )}
                <div className="field">
                  <label>{t('date')}</label>
                  <input
                    type="date"
                    value={activeDraft.date}
                    onChange={(e) => updateDraft({ date: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="preview-actions">
            <button type="button" className="ghost-button" onClick={cancelDraft}>
              <X size={16} /> {t('cancel')}
            </button>
            <button type="button" className="primary-button" onClick={confirmActiveDraft}>
              <Check size={16} /> {t('confirmAction')}
            </button>
          </div>
        </section>
      )}

      {context.lastSavedRecord && phase === 'completed' && (
        <section className="result-banner">
          <span>
            <Check size={16} />
          </span>
          <p>Saved: {context.lastSavedRecord.summary}</p>
          <button
            type="button"
            onClick={() => {
              if (
                context.lastSavedRecord &&
                onUndoLast({ type: context.lastSavedRecord.type, id: context.lastSavedRecord.id })
              ) {
                pushMessage('dost', `Undid: ${context.lastSavedRecord.summary}.`, 'normal')
                setContext((prev) => ({ ...prev, lastSavedRecord: null }))
              }
            }}
          >
            <RotateCcw size={13} /> Undo
          </button>
          <button type="button" onClick={() => onNavigate('overview')}>
            {t('overview')}
          </button>
        </section>
      )}

      <section className="assistant-intents">
        <div>
          <span className="section-kicker">FULL CAPABILITIES</span>
          <h2>Say a transaction, inspect your books, or control the app.</h2>
        </div>
        <div className="intent-grid">
          <IntentCard icon={ShoppingBag} label={t('recordSale')} text="“నేను ఐదు వందల రూపాయలకు అమ్మాను”" />
          <IntentCard icon={Plus} label="Inventory & price edits" text="“Add new item Oil price 140 stock 20” or “Change Tata Tea price to 105”" />
          <IntentCard icon={Receipt} label="Payments & Insights" text="“Payment breakdown” or “Give me shop insights”" />
          <IntentCard icon={BarChart3} label="Site Knowledge & Control" text="“Open Inventory”, “Switch to Telugu”, “How does profit work?”" />
        </div>
      </section>
    </>
  )
}

function intentLabel(intent: ParsedVoiceCommand['intent'], t: (key: string) => string) {
  const labels: Record<ParsedVoiceCommand['intent'], string> = {
    add_sale: t('recordSale'),
    add_expense: t('addExpense'),
    add_inventory: t('addStock'),
    create_product: 'Add new inventory item',
    update_product: 'Update product price/cost',
    create_customer: t('addCustomer'),
    add_credit_payment: t('addCreditPayment'),
    check_sales: t('checkSales'),
    check_expenses: t('checkExpenses'),
    check_stock: t('checkStock'),
    check_profit: t('checkProfit'),
    check_credit: t('checkCredit'),
    payment_breakdown: 'Payment breakdown',
    top_products: t('topProducts'),
    recent_transactions: t('recentTransactions'),
    increasing_expenses: t('increasingExpenses'),
    shop_insights: t('shopInsights'),
    audit_history: 'Audit & movement log',
    search_product: t('searchProduct'),
    daily_summary: t('dailySummary'),
    navigate_view: 'Navigate',
    switch_language: 'Switch language',
    switch_mode: 'Switch workspace',
    export_data: 'Export data',
    site_help: 'DukaanDost Help',
    choose_check_option: 'Choose check option',
    choose_control_option: 'Choose control option',
    confirm_action: t('confirmAction'),
    cancel_action: t('cancel'),
    undo_last: t('undoLast'),
    unknown: 'Inspecting prompt',
  }
  return labels[intent]
}

function IntentCard({ icon: Icon, label, text }: { icon: LucideIcon; label: string; text: string }) {
  return (
    <div className="intent-card">
      <span className="intent-icon">
        <Icon size={17} />
      </span>
      <strong>{label}</strong>
      <p>{text}</p>
    </div>
  )
}
