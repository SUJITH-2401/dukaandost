export type LanguageCode = 'en' | 'hi' | 'mr' | 'bn' | 'ta' | 'te' | 'kn' | 'gu'
export type DataMode = 'demo' | 'mine'
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'credit' | 'other'
export type RecordSource = 'voice' | 'manual'
export type RecordStatus = 'completed' | 'voided'
export type ExpenseCategory =
  | 'rent'
  | 'electricity'
  | 'transportation'
  | 'staff'
  | 'purchases'
  | 'packaging'
  | 'maintenance'
  | 'internet'
  | 'other'
export type InventoryMovementType = 'purchase' | 'adjustment' | 'sale'

export interface Product {
  id: string
  name: string
  category: string
  sku: string
  purchaseCost: number | null
  sellingPrice: number
  stock: number
  minimumStock: number
  archived: boolean
  createdAt: string
  updatedAt: string
}

export interface SaleItem {
  productId: string | null
  productName: string
  quantity: number
  unitPrice: number
  unitCost: number | null
  lineTotal: number
}

export interface Sale {
  id: string
  createdAt: string
  saleDate: string
  items: SaleItem[]
  discount: number
  total: number
  paymentMethod: PaymentMethod
  customerId?: string | null
  customerName?: string
  source: RecordSource
  status: RecordStatus
  note: string
}

export interface Expense {
  id: string
  createdAt: string
  expenseDate: string
  amount: number
  category: ExpenseCategory | string
  description: string
  receiptReference: string
  source: RecordSource
  status: RecordStatus
}

export interface InventoryMovement {
  id: string
  createdAt: string
  productId: string
  productName: string
  type: InventoryMovementType
  quantity: number
  reason: string
  source: RecordSource
}

export interface Customer {
  id: string
  name: string
  phone: string
  note: string
  createdAt: string
  updatedAt: string
}

export interface CreditPayment {
  id: string
  createdAt: string
  paymentDate: string
  customerId: string
  customerName: string
  amount: number
  method: Exclude<PaymentMethod, 'credit'>
  note: string
  source: RecordSource
  status: RecordStatus
}

export interface AuditLog {
  id: string
  createdAt: string
  entityType: 'sale' | 'expense' | 'product' | 'inventory' | 'customer' | 'credit_payment'
  entityId: string
  action: 'created' | 'updated' | 'voided' | 'archived' | 'reset'
  detail: string
}

export interface WorkspaceData {
  products: Product[]
  sales: Sale[]
  expenses: Expense[]
  inventoryMovements: InventoryMovement[]
  customers: Customer[]
  creditPayments: CreditPayment[]
  auditLogs: AuditLog[]
}

export interface StoredState {
  version: 1
  workspace: WorkspaceData
  updatedAt: string
}

export interface DashboardMetrics {
  sales: number
  cashReceived: number
  creditGiven: number
  expenses: number
  netAfterExpenses: number
  cogs: number | null
  grossProfit: number | null
  netOperatingProfit: number | null
  inventoryValue: number | null
  transactionCount: number
  lowStockCount: number
  outstandingCredit: number
}

export interface DateRange {
  key: 'today' | 'yesterday' | '7d' | '30d' | 'custom'
  label: string
  start: string
  end: string
}

export type VoiceIntent =
  | 'add_sale'
  | 'add_expense'
  | 'add_inventory'
  | 'create_product'
  | 'update_product'
  | 'create_customer'
  | 'add_credit_payment'
  | 'check_sales'
  | 'check_expenses'
  | 'check_stock'
  | 'check_profit'
  | 'check_credit'
  | 'payment_breakdown'
  | 'top_products'
  | 'recent_transactions'
  | 'increasing_expenses'
  | 'shop_insights'
  | 'audit_history'
  | 'search_product'
  | 'daily_summary'
  | 'navigate_view'
  | 'switch_language'
  | 'switch_mode'
  | 'export_data'
  | 'site_help'
  | 'choose_check_option'
  | 'choose_control_option'
  | 'confirm_action'
  | 'cancel_action'
  | 'undo_last'
  | 'unknown'

export type AssistantPhase =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'clarification'
  | 'confirming'
  | 'completed'
  | 'failed'

export interface ParsedVoiceCommand {
  intent: VoiceIntent
  confidence: number
  amount: number | null
  quantity: number | null
  unitPrice: number | null
  sellingPrice: number | null
  purchaseCost: number | null
  minimumStock: number | null
  productName: string
  matchedProductId: string | null
  category: string
  date: string
  periodKey: 'today' | 'yesterday' | '7d' | '30d'
  paymentMethod: PaymentMethod | null
  customerName: string
  customerPhone?: string
  targetView?: 'overview' | 'sales' | 'inventory' | 'expenses' | 'customers' | 'assistant' | 'settings'
  targetLanguage?: LanguageCode
  targetMode?: DataMode
  exportFormat?: 'json' | 'csv'
  note: string
  missing: string[]
  clarificationQuestion: string
  explanation: string
  rawSegment: string
}

export interface ConversationContext {
  lastIntent: VoiceIntent | null
  lastProductName: string
  lastProductId: string | null
  lastCustomerName: string
  lastPeriodKey: 'today' | 'yesterday' | '7d' | '30d'
  pendingDraft: ParsedVoiceCommand | null
  lastSavedRecord: { type: 'sale' | 'expense' | 'credit_payment'; id: string; summary: string } | null
}

export interface BusinessInsight {
  id: string
  tone: 'warning' | 'positive' | 'info'
  title: string
  detail: string
  actionView?: 'overview' | 'sales' | 'inventory' | 'expenses' | 'customers' | 'assistant'
}
