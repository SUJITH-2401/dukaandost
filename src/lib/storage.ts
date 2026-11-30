import { translateProductToEnglish } from './productDisplay'
import type {
  AuditLog,
  CreditPayment,
  Customer,
  DashboardMetrics,
  Expense,
  InventoryMovement,
  PaymentMethod,
  Product,
  Sale,
  SaleItem,
  StoredState,
  WorkspaceData,
} from './types'

const MY_KEY = 'dukaandost-my-data-v1'
const DEMO_KEY = 'dukaandost-demo-data-v1'
const MODE_KEY = 'dukaandost-data-mode-v1'
const LANGUAGE_KEY = 'dukaandost-language-v1'
const VOICE_CONSENT_KEY = 'dukaandost-voice-consent-v1'
const VOICE_AUTOSPEAK_KEY = 'dukaandost-voice-autospeak-v1'

const uid = (prefix: string) =>
  `${prefix}_${crypto.randomUUID?.() ?? `${Date.now()}_${Math.random().toString(16).slice(2)}`}`
const nowIso = () => new Date().toISOString()

export function localDateIso(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function offsetLocalDateIso(daysAgo: number): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return localDateIso(d)
}

export function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

export const emptyWorkspace = (): WorkspaceData => ({
  products: [],
  sales: [],
  expenses: [],
  inventoryMovements: [],
  customers: [],
  creditPayments: [],
  auditLogs: [],
})

function normalizeWorkspace(raw: Partial<WorkspaceData> | undefined): WorkspaceData {
  return {
    products: Array.isArray(raw?.products) ? raw.products : [],
    sales: Array.isArray(raw?.sales) ? raw.sales : [],
    expenses: Array.isArray(raw?.expenses) ? raw.expenses : [],
    inventoryMovements: Array.isArray(raw?.inventoryMovements) ? raw.inventoryMovements : [],
    customers: Array.isArray(raw?.customers) ? raw.customers : [],
    creditPayments: Array.isArray(raw?.creditPayments) ? raw.creditPayments : [],
    auditLogs: Array.isArray(raw?.auditLogs) ? raw.auditLogs : [],
  }
}

const sampleProducts: Product[] = [
  {
    id: 'demo_product_tea',
    name: 'Tata Tea 250g',
    category: 'Groceries',
    sku: 'TEA-250',
    purchaseCost: 82,
    sellingPrice: 96,
    stock: 18,
    minimumStock: 8,
    archived: false,
    createdAt: '2026-11-10T08:30:00.000Z',
    updatedAt: '2026-11-28T09:15:00.000Z',
  },
  {
    id: 'demo_product_rice',
    name: 'Basmati Rice 5kg',
    category: 'Groceries',
    sku: 'RICE-5',
    purchaseCost: 410,
    sellingPrice: 480,
    stock: 4,
    minimumStock: 6,
    archived: false,
    createdAt: '2026-11-08T08:30:00.000Z',
    updatedAt: '2026-11-28T09:15:00.000Z',
  },
  {
    id: 'demo_product_biscuit',
    name: 'Parle-G Family Pack',
    category: 'Snacks',
    sku: 'BIS-PG',
    purchaseCost: 28,
    sellingPrice: 35,
    stock: 24,
    minimumStock: 10,
    archived: false,
    createdAt: '2026-11-12T08:30:00.000Z',
    updatedAt: '2026-11-28T09:15:00.000Z',
  },
  {
    id: 'demo_product_milk',
    name: 'Amul Milk 1L',
    category: 'Dairy',
    sku: 'MILK-1',
    purchaseCost: 54,
    sellingPrice: 62,
    stock: 7,
    minimumStock: 8,
    archived: false,
    createdAt: '2026-11-15T08:30:00.000Z',
    updatedAt: '2026-11-28T09:15:00.000Z',
  },
]

const sampleCustomers: Customer[] = [
  {
    id: 'demo_cust_raju',
    name: 'Raju Sharma',
    phone: '9876543210',
    note: 'Regular neighborhood customer',
    createdAt: '2026-11-10T08:30:00.000Z',
    updatedAt: '2026-11-28T09:15:00.000Z',
  },
  {
    id: 'demo_cust_lakshmi',
    name: 'Lakshmi Devi',
    phone: '9848012345',
    note: 'Monthly tea & dairy account',
    createdAt: '2026-11-12T08:30:00.000Z',
    updatedAt: '2026-11-28T09:15:00.000Z',
  },
]

const demoSale = (
  id: string,
  date: string,
  timeSuffix: string,
  item: SaleItem,
  paymentMethod: Sale['paymentMethod'],
  source: Sale['source'] = 'manual',
  customer?: { id: string; name: string },
): Sale => ({
  id,
  createdAt: `${date}T${timeSuffix}`,
  saleDate: date,
  items: [item],
  discount: 0,
  total: item.lineTotal,
  paymentMethod,
  customerId: customer?.id ?? null,
  customerName: customer?.name ?? '',
  source,
  status: 'completed',
  note: '',
})

export const demoWorkspace = (): WorkspaceData => {
  const today = localDateIso()
  const yesterday = offsetLocalDateIso(1)
  const twoDaysAgo = offsetLocalDateIso(2)
  const fourDaysAgo = offsetLocalDateIso(4)
  const sales: Sale[] = [
    demoSale(
      'demo_sale_1',
      today,
      '09:20:00.000Z',
      { productId: 'demo_product_tea', productName: 'Tata Tea 250g', quantity: 2, unitPrice: 96, unitCost: 82, lineTotal: 192 },
      'upi',
    ),
    demoSale(
      'demo_sale_2',
      today,
      '10:15:00.000Z',
      { productId: 'demo_product_biscuit', productName: 'Parle-G Family Pack', quantity: 3, unitPrice: 35, unitCost: 28, lineTotal: 105 },
      'cash',
    ),
    demoSale(
      'demo_sale_3',
      today,
      '11:20:00.000Z',
      { productId: null, productName: 'Quick counter sale', quantity: 1, unitPrice: 250, unitCost: null, lineTotal: 250 },
      'cash',
      'voice',
    ),
    demoSale(
      'demo_sale_credit_1',
      yesterday,
      '17:10:00.000Z',
      { productId: 'demo_product_milk', productName: 'Amul Milk 1L', quantity: 5, unitPrice: 62, unitCost: 54, lineTotal: 310 },
      'credit',
      'manual',
      { id: 'demo_cust_raju', name: 'Raju Sharma' },
    ),
    demoSale(
      'demo_sale_4',
      yesterday,
      '13:40:00.000Z',
      { productId: 'demo_product_rice', productName: 'Basmati Rice 5kg', quantity: 1, unitPrice: 480, unitCost: 410, lineTotal: 480 },
      'upi',
    ),
    demoSale(
      'demo_sale_5',
      twoDaysAgo,
      '11:05:00.000Z',
      { productId: 'demo_product_milk', productName: 'Amul Milk 1L', quantity: 2, unitPrice: 62, unitCost: 54, lineTotal: 124 },
      'cash',
    ),
  ]
  const expenses: Expense[] = [
    {
      id: 'demo_exp_1',
      createdAt: `${today}T10:00:00.000Z`,
      expenseDate: today,
      amount: 850,
      category: 'electricity',
      description: 'Shop electricity bill',
      receiptReference: 'EB-2081',
      source: 'manual',
      status: 'completed',
    },
    {
      id: 'demo_exp_2',
      createdAt: `${today}T12:45:00.000Z`,
      expenseDate: today,
      amount: 200,
      category: 'transportation',
      description: 'Petrol for wholesale pickup',
      receiptReference: '',
      source: 'voice',
      status: 'completed',
    },
    {
      id: 'demo_exp_3',
      createdAt: `${twoDaysAgo}T09:00:00.000Z`,
      expenseDate: twoDaysAgo,
      amount: 1200,
      category: 'purchases',
      description: 'Packaging and carry bags',
      receiptReference: '',
      source: 'manual',
      status: 'completed',
    },
    {
      id: 'demo_exp_4',
      createdAt: `${fourDaysAgo}T14:00:00.000Z`,
      expenseDate: fourDaysAgo,
      amount: 120,
      category: 'transportation',
      description: 'Auto delivery charge',
      receiptReference: '',
      source: 'manual',
      status: 'completed',
    },
  ]
  const creditPayments: CreditPayment[] = [
    {
      id: 'demo_cp_1',
      createdAt: `${today}T08:50:00.000Z`,
      paymentDate: today,
      customerId: 'demo_cust_raju',
      customerName: 'Raju Sharma',
      amount: 110,
      method: 'upi',
      note: 'Partial settlement via UPI',
      source: 'manual',
      status: 'completed',
    },
  ]
  return {
    products: sampleProducts,
    sales,
    expenses,
    inventoryMovements: [
      {
        id: 'demo_move_1',
        createdAt: '2026-11-20T09:00:00.000Z',
        productId: 'demo_product_tea',
        productName: 'Tata Tea 250g',
        type: 'purchase',
        quantity: 20,
        reason: 'Opening stock',
        source: 'manual',
      },
      {
        id: 'demo_move_2',
        createdAt: '2026-11-21T09:00:00.000Z',
        productId: 'demo_product_rice',
        productName: 'Basmati Rice 5kg',
        type: 'purchase',
        quantity: 5,
        reason: 'Opening stock',
        source: 'manual',
      },
      {
        id: 'demo_move_3',
        createdAt: '2026-11-27T14:00:00.000Z',
        productId: 'demo_product_rice',
        productName: 'Basmati Rice 5kg',
        type: 'adjustment',
        quantity: -1,
        reason: 'Damaged packet',
        source: 'manual',
      },
    ],
    customers: sampleCustomers,
    creditPayments,
    auditLogs: [],
  }
}

function readState(key: string, fallback: WorkspaceData): WorkspaceData {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as StoredState
    if (parsed?.version !== 1 || !parsed.workspace) return fallback
    return normalizeWorkspace(parsed.workspace)
  } catch {
    return fallback
  }
}

function writeState(key: string, workspace: WorkspaceData) {
  try {
    const value: StoredState = { version: 1, workspace, updatedAt: nowIso() }
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function getMode(): 'demo' | 'mine' {
  try {
    return localStorage.getItem(MODE_KEY) === 'mine' ? 'mine' : 'demo'
  } catch {
    return 'demo'
  }
}

export function setMode(mode: 'demo' | 'mine') {
  try {
    localStorage.setItem(MODE_KEY, mode)
  } catch {
    /* local-first mode still works for this session */
  }
}

export function getLanguage() {
  try {
    return localStorage.getItem(LANGUAGE_KEY) ?? 'en'
  } catch {
    return 'en'
  }
}

export function setLanguage(language: string) {
  try {
    localStorage.setItem(LANGUAGE_KEY, language)
  } catch {
    /* preference persistence is best effort */
  }
}

export function getVoiceConsent() {
  try {
    return localStorage.getItem(VOICE_CONSENT_KEY) !== 'false'
  } catch {
    return true
  }
}

export function setVoiceConsent(value: boolean) {
  try {
    localStorage.setItem(VOICE_CONSENT_KEY, String(value))
  } catch {
    /* preference persistence is best effort */
  }
}

export function getVoiceAutoSpeak() {
  try {
    return localStorage.getItem(VOICE_AUTOSPEAK_KEY) !== 'false'
  } catch {
    return true
  }
}

export function setVoiceAutoSpeak(value: boolean) {
  try {
    localStorage.setItem(VOICE_AUTOSPEAK_KEY, String(value))
  } catch {
    /* preference persistence is best effort */
  }
}

export function loadWorkspace(mode: 'demo' | 'mine'): WorkspaceData {
  if (mode === 'demo') {
    const state = readState(DEMO_KEY, demoWorkspace())
    try {
      if (!localStorage.getItem(DEMO_KEY)) writeState(DEMO_KEY, state)
    } catch {
      /* continue with in-memory demo data */
    }
    return state
  }
  return readState(MY_KEY, emptyWorkspace())
}

export function saveWorkspace(mode: 'demo' | 'mine', workspace: WorkspaceData) {
  return writeState(mode === 'demo' ? DEMO_KEY : MY_KEY, workspace)
}

export function resetWorkspace(mode: 'demo' | 'mine') {
  saveWorkspace(mode, mode === 'demo' ? demoWorkspace() : emptyWorkspace())
}

export function appendAudit(workspace: WorkspaceData, entry: Omit<AuditLog, 'id' | 'createdAt'>): WorkspaceData {
  return {
    ...workspace,
    auditLogs: [{ ...entry, id: uid('audit'), createdAt: nowIso() }, ...workspace.auditLogs].slice(0, 200),
  }
}

export interface CustomerBalanceSummary {
  customer: Customer
  totalCreditSales: number
  totalRepaid: number
  outstanding: number
  lastActivityDate: string
}

export function getCustomerBalances(workspace: WorkspaceData): CustomerBalanceSummary[] {
  return workspace.customers
    .map((customer) => {
      const custSales = workspace.sales.filter(
        (s) => s.status === 'completed' && s.paymentMethod === 'credit' && s.customerId === customer.id,
      )
      const custPayments = workspace.creditPayments.filter(
        (p) => p.status === 'completed' && p.customerId === customer.id,
      )
      const totalCreditSales = custSales.reduce((sum, s) => sum + s.total, 0)
      const totalRepaid = custPayments.reduce((sum, p) => sum + p.amount, 0)
      const dates = [...custSales.map((s) => s.saleDate), ...custPayments.map((p) => p.paymentDate)].sort()
      return {
        customer,
        totalCreditSales,
        totalRepaid,
        outstanding: Math.max(0, totalCreditSales - totalRepaid),
        lastActivityDate: dates[dates.length - 1] ?? customer.updatedAt.slice(0, 10),
      }
    })
    .sort((a, b) => b.outstanding - a.outstanding || a.customer.name.localeCompare(b.customer.name))
}

export function calculateMetrics(workspace: WorkspaceData, start: string, end: string): DashboardMetrics {
  const validSales = workspace.sales.filter(
    (sale) => sale.status === 'completed' && sale.saleDate >= start && sale.saleDate <= end,
  )
  const validExpenses = workspace.expenses.filter(
    (expense) => expense.status === 'completed' && expense.expenseDate >= start && expense.expenseDate <= end,
  )
  const validRepayments = workspace.creditPayments.filter(
    (p) => p.status === 'completed' && p.paymentDate >= start && p.paymentDate <= end,
  )
  const sales = validSales.reduce((sum, sale) => sum + sale.total, 0)
  const creditGiven = validSales
    .filter((sale) => sale.paymentMethod === 'credit')
    .reduce((sum, sale) => sum + sale.total, 0)
  const cashReceived =
    validSales.filter((sale) => sale.paymentMethod !== 'credit').reduce((sum, sale) => sum + sale.total, 0) +
    validRepayments.reduce((sum, p) => sum + p.amount, 0)
  const expenses = validExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const allHaveCost =
    validSales.length === 0 || validSales.every((sale) => sale.items.every((item) => item.unitCost !== null))
  const cogs = allHaveCost
    ? validSales.reduce(
        (sum, sale) =>
          sum + sale.items.reduce((lineSum, item) => lineSum + (item.unitCost ?? 0) * item.quantity, 0),
        0,
      )
    : null
  const grossProfit = cogs === null ? null : sales - cogs
  const inventoryProducts = workspace.products.filter((product) => !product.archived)
  const inventoryHasCosts =
    inventoryProducts.length === 0 || inventoryProducts.every((product) => product.purchaseCost !== null)
  const inventoryValue = inventoryHasCosts
    ? inventoryProducts.reduce((sum, product) => sum + product.stock * (product.purchaseCost ?? 0), 0)
    : null
  const outstandingCredit = getCustomerBalances(workspace).reduce((sum, item) => sum + item.outstanding, 0)

  return {
    sales,
    cashReceived,
    creditGiven,
    expenses,
    netAfterExpenses: sales - expenses,
    cogs,
    grossProfit,
    netOperatingProfit: grossProfit === null ? null : grossProfit - expenses,
    inventoryValue,
    transactionCount: validSales.length + validExpenses.length + validRepayments.length,
    lowStockCount: inventoryProducts.filter((product) => product.stock <= product.minimumStock).length,
    outstandingCredit,
  }
}

export function createSale(
  workspace: WorkspaceData,
  input: {
    items: SaleItem[]
    discount: number
    paymentMethod: PaymentMethod
    customerId?: string | null
    customerName?: string
    source: Sale['source']
    saleDate?: string
    note?: string
  },
): { workspace: WorkspaceData; sale: Sale; error?: string } {
  const saleDate = input.saleDate ?? localDateIso()
  if (!isValidIsoDate(saleDate)) {
    return { workspace, sale: {} as Sale, error: 'Please select a valid sale date.' }
  }
  const items = input.items
    .filter((item) => item.productName.trim() && Number.isFinite(item.quantity) && item.quantity > 0 && Number.isFinite(item.unitPrice) && item.unitPrice >= 0)
    .map((item) => ({
      ...item,
      productName: item.productName.trim(),
      lineTotal: Math.round(item.quantity * item.unitPrice * 100) / 100,
    }))
  if (!items.length) {
    return { workspace, sale: {} as Sale, error: 'Add at least one valid sale item with quantity and price.' }
  }
  if (!Number.isFinite(input.discount) || input.discount < 0) {
    return { workspace, sale: {} as Sale, error: 'Discount cannot be negative.' }
  }
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
  const discount = Math.min(subtotal, Math.max(0, input.discount))
  const total = Math.round(Math.max(0, subtotal - discount) * 100) / 100
  if (total <= 0) {
    return { workspace, sale: {} as Sale, error: 'Sale total must be greater than zero.' }
  }

  // Check aggregate stock per product across all lines in the sale
  const requestedByProduct = new Map<string, number>()
  for (const item of items) {
    if (item.productId) {
      requestedByProduct.set(item.productId, (requestedByProduct.get(item.productId) ?? 0) + item.quantity)
    }
  }
  for (const [productId, needed] of requestedByProduct.entries()) {
    const product = workspace.products.find((candidate) => candidate.id === productId && !candidate.archived)
    if (!product) {
      return { workspace, sale: {} as Sale, error: 'That product is no longer available.' }
    }
    if (product.stock < needed) {
      return {
        workspace,
        sale: {} as Sale,
        error: `Not enough stock for ${product.name} (${product.stock} remaining, requested ${needed}).`,
      }
    }
  }

  let nextWorkspace = workspace
  let customerId = input.customerId ?? null
  let customerName = (input.customerName ?? '').trim()

  if (input.paymentMethod === 'credit') {
    if (!customerId && !customerName) {
      return { workspace, sale: {} as Sale, error: 'Select or enter a customer name for a credit (udhaar) sale.' }
    }
    if (!customerId && customerName) {
      const needle = customerName.toLowerCase()
      const existing =
        nextWorkspace.customers.find((c) => c.name.toLowerCase() === needle) ??
        nextWorkspace.customers.find(
          (c) => c.name.toLowerCase().startsWith(`${needle} `) || needle.startsWith(`${c.name.toLowerCase()} `),
        )
      if (existing) {
        customerId = existing.id
        customerName = existing.name
      } else {
        const createdCust = upsertCustomer(nextWorkspace, { name: customerName, phone: '', note: '' })
        if (createdCust.error) return { workspace, sale: {} as Sale, error: createdCust.error }
        nextWorkspace = createdCust.workspace
        customerId = createdCust.customer.id
        customerName = createdCust.customer.name
      }
    } else if (customerId) {
      const found = nextWorkspace.customers.find((c) => c.id === customerId)
      customerName = found?.name ?? customerName
    }
  }

  const sale: Sale = {
    id: uid('sale'),
    createdAt: nowIso(),
    saleDate,
    items,
    discount,
    total,
    paymentMethod: input.paymentMethod,
    customerId,
    customerName,
    source: input.source,
    status: 'completed',
    note: (input.note ?? '').trim(),
  }

  let products = nextWorkspace.products
  let movements = nextWorkspace.inventoryMovements
  for (const item of items) {
    if (item.productId) {
      products = products.map((product) =>
        product.id === item.productId
          ? { ...product, stock: Math.round((product.stock - item.quantity) * 1000) / 1000, updatedAt: nowIso() }
          : product,
      )
      movements = [
        {
          id: uid('move'),
          createdAt: nowIso(),
          productId: item.productId,
          productName: item.productName,
          type: 'sale',
          quantity: -item.quantity,
          reason: `Sale ${sale.id}`,
          source: input.source,
        },
        ...movements,
      ]
    }
  }
  const next = appendAudit(
    {
      ...nextWorkspace,
      products,
      inventoryMovements: movements,
      sales: [sale, ...nextWorkspace.sales],
    },
    {
      entityType: 'sale',
      entityId: sale.id,
      action: 'created',
      detail: `Sale for ₹${sale.total}${customerName ? ` (${customerName})` : ''}`,
    },
  )
  return { workspace: next, sale }
}

export function createExpense(
  workspace: WorkspaceData,
  input: Omit<Expense, 'id' | 'createdAt' | 'status'>,
): { workspace: WorkspaceData; expense: Expense; error?: string } {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { workspace, expense: {} as Expense, error: 'Expense amount must be greater than zero.' }
  }
  const expenseDate = input.expenseDate || localDateIso()
  if (!isValidIsoDate(expenseDate)) {
    return { workspace, expense: {} as Expense, error: 'Please select a valid expense date.' }
  }
  const expense: Expense = {
    ...input,
    expenseDate,
    category: input.category.trim() || 'other',
    id: uid('expense'),
    createdAt: nowIso(),
    status: 'completed',
    description: input.description.trim() || 'Business expense',
    receiptReference: (input.receiptReference ?? '').trim(),
  }
  const next = appendAudit(
    { ...workspace, expenses: [expense, ...workspace.expenses] },
    {
      entityType: 'expense',
      entityId: expense.id,
      action: 'created',
      detail: `Expense for ₹${expense.amount} (${expense.category})`,
    },
  )
  return { workspace: next, expense }
}

export function upsertProduct(
  workspace: WorkspaceData,
  input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): { workspace: WorkspaceData; product: Product; error?: string } {
  if (!input.name.trim()) return { workspace, product: {} as Product, error: 'Product name is required.' }
  if (
    !Number.isFinite(input.sellingPrice) ||
    input.sellingPrice < 0 ||
    !Number.isFinite(input.stock) ||
    input.stock < 0 ||
    !Number.isFinite(input.minimumStock) ||
    input.minimumStock < 0 ||
    (input.purchaseCost !== null && (!Number.isFinite(input.purchaseCost) || input.purchaseCost < 0))
  ) {
    return { workspace, product: {} as Product, error: 'Use valid non-negative product values.' }
  }
  const existing = input.id ? workspace.products.find((product) => product.id === input.id) : undefined
  const product: Product = {
    ...input,
    id: existing?.id ?? uid('product'),
    name: input.name.trim(),
    category: input.category.trim() || 'General',
    sku: input.sku.trim(),
    createdAt: existing?.createdAt ?? nowIso(),
    updatedAt: nowIso(),
  }
  const products = existing
    ? workspace.products.map((candidate) => (candidate.id === product.id ? product : candidate))
    : [product, ...workspace.products]
  let movements = workspace.inventoryMovements
  if (!existing && product.stock > 0) {
    movements = [
      {
        id: uid('move'),
        createdAt: nowIso(),
        productId: product.id,
        productName: product.name,
        type: 'purchase',
        quantity: product.stock,
        reason: 'Opening stock on item creation',
        source: 'manual',
      },
      ...movements,
    ]
  }
  const next = appendAudit(
    { ...workspace, products, inventoryMovements: movements },
    {
      entityType: 'product',
      entityId: product.id,
      action: existing ? 'updated' : 'created',
      detail: `${existing ? 'Updated' : 'Added'} ${product.name}`,
    },
  )
  return { workspace: next, product }
}

export function addStock(
  workspace: WorkspaceData,
  input: { productId: string; quantity: number; reason: string; source: 'manual' | 'voice'; exceptional?: boolean },
): { workspace: WorkspaceData; error?: string; requiresExceptional?: boolean } {
  const product = workspace.products.find((candidate) => candidate.id === input.productId && !candidate.archived)
  if (!product) return { workspace, error: 'Choose an active product first.' }
  if (!Number.isFinite(input.quantity) || input.quantity === 0) {
    return { workspace, error: 'Enter a non-zero stock quantity.' }
  }
  if (product.stock + input.quantity < 0 && !input.exceptional) {
    return {
      workspace,
      requiresExceptional: true,
      error: `This adjustment would make ${product.name} stock negative (${product.stock + input.quantity}). Tick "Allow exceptional negative stock" to confirm.`,
    }
  }
  const type = input.quantity > 0 ? 'purchase' : 'adjustment'
  const products = workspace.products.map((candidate) =>
    candidate.id === product.id
      ? { ...product, stock: Math.round((product.stock + input.quantity) * 1000) / 1000, updatedAt: nowIso() }
      : candidate,
  )
  const movement: InventoryMovement = {
    id: uid('move'),
    createdAt: nowIso(),
    productId: product.id,
    productName: product.name,
    type,
    quantity: input.quantity,
    reason: input.reason.trim() || (type === 'purchase' ? 'Stock purchase' : 'Stock adjustment'),
    source: input.source,
  }
  const next = appendAudit(
    { ...workspace, products, inventoryMovements: [movement, ...workspace.inventoryMovements] },
    {
      entityType: 'inventory',
      entityId: movement.id,
      action: 'created',
      detail: `${movement.quantity > 0 ? 'Added' : 'Adjusted'} ${movement.quantity} ${product.name}`,
    },
  )
  return { workspace: next }
}

export function upsertCustomer(
  workspace: WorkspaceData,
  input: { id?: string; name: string; phone?: string; note?: string },
): { workspace: WorkspaceData; customer: Customer; error?: string } {
  const name = input.name.trim()
  if (!name) return { workspace, customer: {} as Customer, error: 'Customer name is required.' }
  const existing = input.id ? workspace.customers.find((c) => c.id === input.id) : undefined
  const customer: Customer = {
    id: existing?.id ?? uid('cust'),
    name,
    phone: (input.phone ?? '').trim(),
    note: (input.note ?? '').trim(),
    createdAt: existing?.createdAt ?? nowIso(),
    updatedAt: nowIso(),
  }
  const customers = existing
    ? workspace.customers.map((c) => (c.id === customer.id ? customer : c))
    : [customer, ...workspace.customers]
  const next = appendAudit(
    { ...workspace, customers },
    {
      entityType: 'customer',
      entityId: customer.id,
      action: existing ? 'updated' : 'created',
      detail: `${existing ? 'Updated' : 'Added'} customer ${customer.name}`,
    },
  )
  return { workspace: next, customer }
}

export function recordCreditPayment(
  workspace: WorkspaceData,
  input: {
    customerId?: string
    customerName?: string
    amount: number
    method: Exclude<PaymentMethod, 'credit'>
    paymentDate?: string
    note?: string
    source: CreditPayment['source']
  },
): { workspace: WorkspaceData; payment: CreditPayment; error?: string } {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { workspace, payment: {} as CreditPayment, error: 'Repayment amount must be greater than zero.' }
  }
  const paymentDate = input.paymentDate ?? localDateIso()
  if (!isValidIsoDate(paymentDate)) {
    return { workspace, payment: {} as CreditPayment, error: 'Please select a valid payment date.' }
  }
  let customer = input.customerId ? workspace.customers.find((c) => c.id === input.customerId) : undefined
  if (!customer && input.customerName) {
    const needle = input.customerName.trim().toLowerCase()
    customer =
      workspace.customers.find((c) => c.name.toLowerCase() === needle) ??
      workspace.customers.find((c) => c.name.toLowerCase().includes(needle))
  }
  if (!customer) {
    return { workspace, payment: {} as CreditPayment, error: 'Customer not found. Add the customer first.' }
  }
  const payment: CreditPayment = {
    id: uid('cpay'),
    createdAt: nowIso(),
    paymentDate,
    customerId: customer.id,
    customerName: customer.name,
    amount: Math.round(input.amount * 100) / 100,
    method: input.method,
    note: (input.note ?? '').trim(),
    source: input.source,
    status: 'completed',
  }
  const next = appendAudit(
    { ...workspace, creditPayments: [payment, ...workspace.creditPayments] },
    {
      entityType: 'credit_payment',
      entityId: payment.id,
      action: 'created',
      detail: `Received ₹${payment.amount} from ${customer.name}`,
    },
  )
  return { workspace: next, payment }
}

export function voidCreditPayment(workspace: WorkspaceData, paymentId: string): WorkspaceData {
  const payment = workspace.creditPayments.find((p) => p.id === paymentId)
  if (!payment || payment.status === 'voided') return workspace
  return appendAudit(
    {
      ...workspace,
      creditPayments: workspace.creditPayments.map((p) => (p.id === paymentId ? { ...p, status: 'voided' } : p)),
    },
    { entityType: 'credit_payment', entityId: paymentId, action: 'voided', detail: `Voided repayment from ${payment.customerName}` },
  )
}

export function voidSale(workspace: WorkspaceData, saleId: string): WorkspaceData {
  const sale = workspace.sales.find((candidate) => candidate.id === saleId)
  if (!sale || sale.status === 'voided') return workspace
  let products = workspace.products
  let movements = workspace.inventoryMovements
  for (const item of sale.items) {
    if (item.productId) {
      products = products.map((product) =>
        product.id === item.productId
          ? { ...product, stock: Math.round((product.stock + item.quantity) * 1000) / 1000, updatedAt: nowIso() }
          : product,
      )
      movements = [
        {
          id: uid('move'),
          createdAt: nowIso(),
          productId: item.productId,
          productName: item.productName,
          type: 'adjustment',
          quantity: item.quantity,
          reason: `Reversal for voided sale ${sale.id}`,
          source: 'manual',
        },
        ...movements,
      ]
    }
  }
  return appendAudit(
    {
      ...workspace,
      products,
      inventoryMovements: movements,
      sales: workspace.sales.map((candidate) => (candidate.id === saleId ? { ...candidate, status: 'voided' } : candidate)),
    },
    { entityType: 'sale', entityId: saleId, action: 'voided', detail: 'Sale voided and itemized stock restored' },
  )
}

export function voidExpense(workspace: WorkspaceData, expenseId: string): WorkspaceData {
  const expense = workspace.expenses.find((candidate) => candidate.id === expenseId)
  if (!expense || expense.status === 'voided') return workspace
  return appendAudit(
    {
      ...workspace,
      expenses: workspace.expenses.map((item) => (item.id === expenseId ? { ...item, status: 'voided' } : item)),
    },
    { entityType: 'expense', entityId: expenseId, action: 'voided', detail: 'Expense voided' },
  )
}

export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value)
}

export function formatCompactMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: abs < 1000 ? 0 : 1,
    notation: abs >= 100000 ? 'compact' : 'standard',
  }).format(value)
}

export function formatDateTime(value: string) {
  const dt = new Date(value)
  if (Number.isNaN(dt.getTime())) return value
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(dt)
}

export function getDates(key: 'today' | 'yesterday' | '7d' | '30d' | 'custom', customStart?: string, customEnd?: string) {
  const today = localDateIso()
  if (key === 'custom') {
    const start = isValidIsoDate(customStart) ? customStart : today
    const end = isValidIsoDate(customEnd) ? customEnd : today
    return start <= end ? { start, end } : { start: end, end: start }
  }
  if (key === 'yesterday') {
    const d = offsetLocalDateIso(1)
    return { start: d, end: d }
  }
  if (key === '7d' || key === '30d') {
    return { start: offsetLocalDateIso(key === '7d' ? 6 : 29), end: today }
  }
  return { start: today, end: today }
}

export function seededProductSaleItem(product: Product): SaleItem {
  return {
    productId: product.id,
    productName: product.name,
    quantity: 1,
    unitPrice: product.sellingPrice,
    unitCost: product.purchaseCost,
    lineTotal: product.sellingPrice,
  }
}

export function archiveProduct(workspace: WorkspaceData, productId: string): WorkspaceData {
  const product = workspace.products.find((candidate) => candidate.id === productId)
  if (!product) return workspace
  return appendAudit(
    {
      ...workspace,
      products: workspace.products.map((candidate) =>
        candidate.id === productId ? { ...candidate, archived: true, updatedAt: nowIso() } : candidate,
      ),
    },
    { entityType: 'product', entityId: productId, action: 'archived', detail: `Archived ${product.name}` },
  )
}

const PRODUCT_SYNONYMS: Record<string, string[]> = {
  rice: ['chawal', 'chaval', 'tandul', 'bhat', 'arisi', 'biyyam', 'akki', 'chokha', 'basmati', 'चावल', 'तांदूळ', 'চাল', 'அரிசி', 'బియ్యం', 'అన్నం', 'ಅಕ್ಕಿ', 'ચોખા'],
  tea: ['chai', 'chay', 'chaha', 'chaya', 'patti', 'teaneer', 'chaha_mr', 'चाय', 'चहा', 'চা', 'தேநீர்', 'டீ', 'టీ', 'చాయ్', 'ಚಹಾ', 'ಟೀ', 'ચા'],
  milk: ['doodh', 'dudh', 'paal', 'paalu', 'palu', 'haalu', 'amul', 'दूध', 'दुध', 'দুধ', 'பால்', 'పాలు', 'పాల', 'ಹಾಲು', 'દૂધ'],
  biscuit: ['biscuits', 'parle', 'parleg', 'biskut', 'bisket', 'बिस्कुट', 'बिस्कीट', 'বিস্কুট', 'பிஸ்கட்', 'బిస్కెట్', 'బిస్కెట్లు', 'ಬಿಸ್ಕತ್ತು', 'બિસ્કિટ'],
  oil: ['tel', 'tail', 'ennai', 'nune', 'enne', 'sunflower', 'तेल', 'তেল', 'எண்ணெய்', 'నూనె', 'ఆయిల్', 'ಎಣ್ಣೆ', 'તેલ'],
  sugar: ['cheeni', 'chini', 'shakkar', 'sakhar', 'sarkkarai', 'panchadara', 'sakkare', 'khand', 'चीनी', 'शक्कर', 'साखर', 'চিনি', 'சர்க்கரை', 'పంచదార', 'చక్కెర', 'సక్కెర', 'ಸಕ್ಕರೆ', 'ખાંડ'],
  salt: ['namak', 'mith', 'lobon', 'uppu', 'meethu', 'नमक', 'मीठ', 'লবণ', 'உப்பு', 'ఉప్పు', 'ಉಪ್ಪು', 'મીઠું'],
  dal: ['daal', 'paruppu', 'pappu', 'bele', 'दाल', 'डाळ', 'ডাল', 'பருப்பு', 'పప్పు', 'ಬೇಳೆ', 'દાળ'],
  flour: ['atta', 'aata', 'pindi', 'maida', 'आटा', 'पीठ', 'আটা', 'மாவு', 'పిండి', 'ಹಿಟ್ಟು', 'લોટ'],
  soap: ['sabun', 'sabbu', 'saban', 'saboo', 'साबुन', 'साबण', 'সাবান', 'சோப்பு', 'సబ్బు', 'ಸಾಬೂನು', 'સાબુ'],
}

const STOP_TOKENS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'have', 'has', 'had', 'left', 'add', 'new', 'item', 'items',
  'product', 'products', 'stock', 'inventory', 'price', 'cost', 'rate', 'mrp', 'sell', 'sold', 'sale', 'sales',
  'buy', 'bought', 'purchase', 'purchased', 'spent', 'spend', 'expense', 'expenses', 'rupees', 'rupaye', 'rupee',
  'packets', 'packet', 'packs', 'pack', 'bags', 'bag', 'kilo', 'kilos', 'today', 'yesterday', 'tomorrow',
  'please', 'plz', 'kindly', 'just', 'only', 'also', 'then', 'when', 'where', 'what', 'which', 'who', 'why', 'how',
  'can', 'could', 'would', 'should', 'will', 'shall', 'may', 'might', 'did', 'does', 'doing', 'done', 'make', 'made',
  'give', 'gave', 'take', 'took', 'want', 'wanted', 'need', 'needed', 'wait', 'waited', 'waiting', 'came', 'come',
  'going', 'went', 'go', 'opened', 'open', 'close', 'closed', 'shop', 'store', 'dukaan', 'customer', 'customers',
  'friend', 'friends', 'people', 'someone', 'something', 'anything', 'everything', 'nothing', 'stuff', 'things',
  'thing', 'goods', 'order', 'bill', 'receipt', 'cash', 'upi', 'card', 'credit', 'udhaar', 'udhar', 'paid', 'pay',
  'via', 'using', 'through', 'into', 'onto', 'over', 'under', 'above', 'below', 'about', 'around', 'because', 'since',
  'while', 'after', 'before', 'during', 'minutes', 'minute', 'hours', 'hour', 'days', 'day', 'week', 'month', 'year',
  'very', 'much', 'many', 'more', 'most', 'some', 'few', 'several', 'quick', 'quickly', 'fast', 'late', 'early',
  'nice', 'good', 'great', 'best', 'happy', 'sorry', 'thanks', 'thank', 'hello', 'namaste', 'there', 'here', 'they',
  'them', 'their', 'your', 'yours', 'our', 'ours', 'his', 'her', 'its', 'you', 'she', 'him', 'are', 'was', 'were',
  'been', 'being', 'not', 'but', 'yet', 'nor', 'than', 'then', 'called', 'named', 'check', 'show', 'find', 'tell',
  'kharcha', 'kharchu', 'chesanu', 'chesa', 'ammanu', 'becha', 'bikri', 'enti', 'entha', 'undi', 'cheppu', 'nenu',
  'ने', 'को', 'का', 'की', 'के', 'में', 'पर', 'से', 'और', 'या', 'है', 'हैं', 'था', 'थे', 'थी', 'हूँ', 'आज', 'कल',
  'मैं', 'हम', 'आप', 'यह', 'वह', 'क्या', 'कब', 'कहाँ', 'कैसे', 'कितना', 'कितने', 'कृपया', 'सामान', 'वस्तु', 'चीज',
  'నేను', 'మేము', 'మీరు', 'ఇది', 'అది', 'ఈ', 'ఆ', 'లో', 'కి', 'కు', 'తో', 'నుండి', 'మరియు', 'ఉంది', 'ఎంత', 'ఎలా',
  'రోజు', 'నేడు', 'నిన్న', 'రేపు', 'దయచేసి', 'సరుకు', 'వస్తువు', 'అమ్మాను', 'కొన్నాను', 'ఖర్చు', 'రూపాయలు',
  'मी', 'आम्ही', 'तुम्ही', 'आहे', 'आहेत', 'आज', 'उद्या', 'काल', 'आणि', 'कृपया', 'सामान', 'वस्तू',
  'আমি', 'আমরা', 'আপনি', 'আছে', 'আজ', 'গতকাল', 'এবং', 'দয়া', 'জিনিস',
  'நான்', 'நாங்கள்', 'நீங்கள்', 'இன்று', 'நேற்று', 'மற்றும்', 'உள்ளது', 'பொருள்',
  'ನಾನು', 'ನಾವು', 'ನೀವು', 'ಇಂದು', 'ನಿನ್ನೆ', 'ಮತ್ತು', 'ಇದೆ', 'ವಸ್ತು',
  'હું', 'અમે', 'તમે', 'આજે', 'ગઈકાલે', 'અને', 'છે', 'વસ્તુ',
])

const UNIT_ONLY_TOKENS = new Set(['1kg', '2kg', '5kg', '10kg', '25kg', '500g', '250g', '100g', '50g', '1l', '2l', '500ml', '200ml', '100ml', '75g', 'pack'])

function escapeRegexLiteral(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasPhraseBoundary(haystack: string, needle: string): boolean {
  if (!needle) return false
  const re = new RegExp(`(?:^|[\\s,.;:!?'\\"()-])${escapeRegexLiteral(needle)}(?=$|[\\s,.;:!?'\\"()-])`, 'i')
  return re.test(haystack)
}

function extractRawProductTokens(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => {
      if (!t || STOP_TOKENS.has(t) || UNIT_ONLY_TOKENS.has(t)) return false
      const hasNonAscii = /[^\x00-\x7F]/.test(t)
      return hasNonAscii ? t.length >= 2 : t.length >= 3
    })
}

export function expandProductTokens(query: string): string[] {
  const rawTokens = extractRawProductTokens(query)
  const expanded = new Set<string>()
  for (const token of rawTokens) {
    expanded.add(token)
    if (token.endsWith('s') && token.length > 3) expanded.add(token.slice(0, -1))
    for (const [canonical, aliases] of Object.entries(PRODUCT_SYNONYMS)) {
      if (token === canonical || aliases.includes(token)) {
        expanded.add(canonical)
        for (const a of aliases) expanded.add(a)
      }
    }
  }
  return Array.from(expanded)
}

export function findBestProductMatch(
  products: Product[],
  query: string,
  options: { includeCategory?: boolean } = {},
): Product | undefined {
  const active = products.filter((p) => !p.archived)
  const clean = query.toLowerCase().trim()
  if (!clean || STOP_TOKENS.has(clean)) return undefined
  const cleanEng = /[^\x00-\x7F]/.test(clean) ? translateProductToEnglish(clean).toLowerCase().trim() : ''

  const exact = active.find((p) => {
    const pLow = p.name.toLowerCase()
    const pEng = /[^\x00-\x7F]/.test(p.name) ? translateProductToEnglish(p.name).toLowerCase() : ''
    const pCompare = pEng || pLow
    return (
      pLow === clean ||
      p.sku.toLowerCase() === clean ||
      (cleanEng && pCompare === cleanEng) ||
      (pEng && (pEng === clean || (cleanEng && pEng === cleanEng)))
    )
  })
  if (exact) return exact

  const cleanWordCount = clean.split(/\s+/).filter(Boolean).length
  const cleanEngWordCount = cleanEng ? cleanEng.split(/\s+/).filter(Boolean).length : 0
  const directSub = active.find((p) => {
    const pName = p.name.toLowerCase()
    const pEng = /[^\x00-\x7F]/.test(p.name) ? translateProductToEnglish(p.name).toLowerCase() : ''
    if ((cleanWordCount <= 4 || cleanEngWordCount <= 4) && !UNIT_ONLY_TOKENS.has(clean)) {
      if (hasPhraseBoundary(pName, clean) || (cleanEng && hasPhraseBoundary(pName, cleanEng))) return true
      if (pEng && (hasPhraseBoundary(pEng, clean) || (cleanEng && hasPhraseBoundary(pEng, cleanEng)))) return true
    }
    return (
      hasPhraseBoundary(clean, pName) ||
      (Boolean(cleanEng) && hasPhraseBoundary(cleanEng, pName)) ||
      (Boolean(pEng) && (hasPhraseBoundary(clean, pEng) || (Boolean(cleanEng) && hasPhraseBoundary(cleanEng, pEng))))
    )
  })
  if (directSub) return directSub

  const rawTokens = extractRawProductTokens(clean)
  const engTokens = cleanEng && cleanEng !== clean ? extractRawProductTokens(cleanEng) : []
  const queryTokens = engTokens.length ? engTokens : rawTokens
  if (!queryTokens.length) return undefined

  let best: Product | undefined
  let bestScore = 0
  for (const product of active) {
    const pEng = /[^\x00-\x7F]/.test(product.name) ? translateProductToEnglish(product.name).toLowerCase() : ''
    const hay = options.includeCategory
      ? `${product.name} ${pEng} ${product.category} ${product.sku}`.toLowerCase()
      : `${product.name} ${pEng} ${product.sku}`.toLowerCase()
    const hayWords = hay.split(/[\s\-_/]+/).filter((w) => w && !UNIT_ONLY_TOKENS.has(w))
    let score = 0
    let matchedRawCount = 0

    for (const rawToken of queryTokens) {
      const variants = expandProductTokens(rawToken)
      let tokenScore = 0
      for (const variant of variants) {
        if (hayWords.some((w) => w === variant)) tokenScore = Math.max(tokenScore, variant.length * 3)
        else if (hayWords.some((w) => variant.length >= 4 && w.startsWith(variant))) {
          tokenScore = Math.max(tokenScore, variant.length * 2)
        } else if (variant.length >= 5 && hay.includes(variant)) {
          tokenScore = Math.max(tokenScore, variant.length)
        }
      }
      if (tokenScore > 0) {
        matchedRawCount += 1
        score += tokenScore
      }
    }

    // Prevent partial brand collision on multi-word unlisted items (e.g. "Amul Butter" matching "Amul Milk 1L")
    const requiredMatches = queryTokens.length >= 2 ? Math.max(2, Math.ceil(queryTokens.length * 0.6)) : 1
    if (matchedRawCount < requiredMatches) continue

    if (score > bestScore) {
      bestScore = score
      best = product
    }
  }
  return bestScore > 0 ? best : undefined
}

export function productMatches(product: Product, query: string) {
  const needle = query.toLowerCase().trim()
  if (!needle) return true
  const pEng = /[^\x00-\x7F]/.test(product.name) ? translateProductToEnglish(product.name).toLowerCase() : ''
  const needleEng = /[^\x00-\x7F]/.test(needle) ? translateProductToEnglish(needle).toLowerCase() : ''
  const hay = `${product.name} ${pEng} ${product.category} ${product.sku}`.toLowerCase()
  if (hay.includes(needle) || (needleEng && hay.includes(needleEng))) return true
  const tokens = [...expandProductTokens(needle), ...(needleEng ? expandProductTokens(needleEng) : [])]
  return tokens.some((token) => hay.includes(token))
}

export function exportWorkspaceJson(workspace: WorkspaceData): string {
  return JSON.stringify({ version: 1, exportedAt: nowIso(), workspace }, null, 2)
}

export function exportLedgerCsv(workspace: WorkspaceData): string {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`
  const header = ['Date', 'Type', 'Description', 'CategoryOrMethod', 'Amount', 'Source', 'Status'].join(',')
  const rows = [
    ...workspace.sales.map((s) =>
      [
        s.saleDate,
        'Sale',
        s.items.map((i) => `${i.productName} x${i.quantity}`).join('; '),
        s.paymentMethod,
        s.total,
        s.source,
        s.status,
      ]
        .map(escape)
        .join(','),
    ),
    ...workspace.expenses.map((e) =>
      [e.expenseDate, 'Expense', e.description, e.category, e.amount, e.source, e.status].map(escape).join(','),
    ),
    ...workspace.creditPayments.map((p) =>
      [p.paymentDate, 'CreditRepayment', `From ${p.customerName}`, p.method, p.amount, p.source, p.status]
        .map(escape)
        .join(','),
    ),
  ]
  return [header, ...rows].join('\n')
}
