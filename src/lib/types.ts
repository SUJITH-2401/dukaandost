export type LanguageCode = 'en' | 'hi' | 'mr' | 'bn' | 'ta' | 'te' | 'kn' | 'gu'
export type DataMode = 'demo' | 'mine'
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'other'
export type RecordSource = 'voice' | 'manual'
export type RecordStatus = 'completed' | 'voided'
export type ExpenseCategory = 'rent' | 'electricity' | 'transportation' | 'staff' | 'purchases' | 'packaging' | 'maintenance' | 'internet' | 'other'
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

export interface AuditLog {
  id: string
  createdAt: string
  entityType: 'sale' | 'expense' | 'product' | 'inventory'
  entityId: string
  action: 'created' | 'updated' | 'voided' | 'archived' | 'reset'
  detail: string
}

export interface WorkspaceData {
  products: Product[]
  sales: Sale[]
  expenses: Expense[]
  inventoryMovements: InventoryMovement[]
  auditLogs: AuditLog[]
}

export interface StoredState {
  version: 1
  workspace: WorkspaceData
  updatedAt: string
}

export interface DashboardMetrics {
  sales: number
  expenses: number
  cogs: number | null
  grossProfit: number | null
  netOperatingProfit: number | null
  inventoryValue: number | null
  transactionCount: number
  lowStockCount: number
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
  | 'check_sales'
  | 'check_expenses'
  | 'check_stock'
  | 'search_product'
  | 'daily_summary'
  | 'unknown'

export interface ParsedVoiceCommand {
  intent: VoiceIntent
  confidence: number
  amount: number | null
  quantity: number | null
  productName: string
  category: string
  date: string
  paymentMethod: PaymentMethod | null
  missing: string[]
  explanation: string
}
