import type { AuditLog, DashboardMetrics, Expense, InventoryMovement, Product, Sale, SaleItem, StoredState, WorkspaceData } from './types'

const MY_KEY = 'dukaandost-my-data-v1'
const DEMO_KEY = 'dukaandost-demo-data-v1'
const MODE_KEY = 'dukaandost-data-mode-v1'
const LANGUAGE_KEY = 'dukaandost-language-v1'
const VOICE_CONSENT_KEY = 'dukaandost-voice-consent-v1'

const uid = (prefix: string) => `${prefix}_${crypto.randomUUID?.() ?? `${Date.now()}_${Math.random().toString(16).slice(2)}`}`
const nowIso = () => new Date().toISOString()
const todayIso = () => new Date().toISOString().slice(0, 10)

export const emptyWorkspace = (): WorkspaceData => ({ products: [], sales: [], expenses: [], inventoryMovements: [], auditLogs: [] })

const sampleProducts: Product[] = [
  { id: 'demo_product_tea', name: 'Tata Tea 250g', category: 'Groceries', sku: 'TEA-250', purchaseCost: 82, sellingPrice: 96, stock: 18, minimumStock: 8, archived: false, createdAt: '2026-11-10T08:30:00.000Z', updatedAt: '2026-11-28T09:15:00.000Z' },
  { id: 'demo_product_rice', name: 'Basmati Rice 5kg', category: 'Groceries', sku: 'RICE-5', purchaseCost: 410, sellingPrice: 480, stock: 4, minimumStock: 6, archived: false, createdAt: '2026-11-08T08:30:00.000Z', updatedAt: '2026-11-28T09:15:00.000Z' },
  { id: 'demo_product_biscuit', name: 'Parle-G Family Pack', category: 'Snacks', sku: 'BIS-PG', purchaseCost: 28, sellingPrice: 35, stock: 24, minimumStock: 10, archived: false, createdAt: '2026-11-12T08:30:00.000Z', updatedAt: '2026-11-28T09:15:00.000Z' },
  { id: 'demo_product_milk', name: 'Amul Milk 1L', category: 'Dairy', sku: 'MILK-1', purchaseCost: 54, sellingPrice: 62, stock: 7, minimumStock: 8, archived: false, createdAt: '2026-11-15T08:30:00.000Z', updatedAt: '2026-11-28T09:15:00.000Z' },
]

const demoSale = (id: string, date: string, item: SaleItem, paymentMethod: Sale['paymentMethod'], source: Sale['source'] = 'manual'): Sale => ({ id, createdAt: `${date}T11:20:00.000Z`, saleDate: date, items: [item], discount: 0, total: item.lineTotal, paymentMethod, source, status: 'completed', note: '' })

export const demoWorkspace = (): WorkspaceData => {
  const sales = [
    demoSale('demo_sale_1', todayIso(), { productId: 'demo_product_tea', productName: 'Tata Tea 250g', quantity: 2, unitPrice: 96, unitCost: 82, lineTotal: 192 }, 'upi'),
    demoSale('demo_sale_2', todayIso(), { productId: 'demo_product_biscuit', productName: 'Parle-G Family Pack', quantity: 3, unitPrice: 35, unitCost: 28, lineTotal: 105 }, 'cash'),
    demoSale('demo_sale_3', todayIso(), { productId: null, productName: 'Quick counter sale', quantity: 1, unitPrice: 250, unitCost: null, lineTotal: 250 }, 'cash', 'voice'),
    demoSale('demo_sale_4', new Date(Date.now() - 86400000).toISOString().slice(0, 10), { productId: 'demo_product_rice', productName: 'Basmati Rice 5kg', quantity: 1, unitPrice: 480, unitCost: 410, lineTotal: 480 }, 'upi'),
    demoSale('demo_sale_5', new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10), { productId: 'demo_product_milk', productName: 'Amul Milk 1L', quantity: 2, unitPrice: 62, unitCost: 54, lineTotal: 124 }, 'cash'),
  ]
  const expenses: Expense[] = [
    { id: 'demo_exp_1', createdAt: `${todayIso()}T10:00:00.000Z`, expenseDate: todayIso(), amount: 850, category: 'electricity', description: 'Shop electricity bill', receiptReference: 'EB-2081', source: 'manual', status: 'completed' },
    { id: 'demo_exp_2', createdAt: `${todayIso()}T12:45:00.000Z`, expenseDate: todayIso(), amount: 200, category: 'transportation', description: 'Petrol for wholesale pickup', receiptReference: '', source: 'voice', status: 'completed' },
    { id: 'demo_exp_3', createdAt: `${new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10)}T09:00:00.000Z`, expenseDate: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10), amount: 1200, category: 'purchases', description: 'Packaging and carry bags', receiptReference: '', source: 'manual', status: 'completed' },
  ]
  return {
    products: sampleProducts,
    sales,
    expenses,
    inventoryMovements: [
      { id: 'demo_move_1', createdAt: '2026-11-20T09:00:00.000Z', productId: 'demo_product_tea', productName: 'Tata Tea 250g', type: 'purchase', quantity: 20, reason: 'Opening stock', source: 'manual' },
      { id: 'demo_move_2', createdAt: '2026-11-21T09:00:00.000Z', productId: 'demo_product_rice', productName: 'Basmati Rice 5kg', type: 'purchase', quantity: 5, reason: 'Opening stock', source: 'manual' },
      { id: 'demo_move_3', createdAt: '2026-11-27T14:00:00.000Z', productId: 'demo_product_rice', productName: 'Basmati Rice 5kg', type: 'adjustment', quantity: -1, reason: 'Damaged packet', source: 'manual' },
    ],
    auditLogs: [],
  }
}

function readState(key: string, fallback: WorkspaceData): WorkspaceData {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as StoredState
    if (parsed?.version !== 1 || !parsed.workspace) return fallback
    return parsed.workspace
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
  try { return localStorage.getItem(MODE_KEY) === 'mine' ? 'mine' : 'demo' } catch { return 'demo' }
}

export function setMode(mode: 'demo' | 'mine') {
  try { localStorage.setItem(MODE_KEY, mode) } catch { /* local-first mode still works for this session */ }
}

export function getLanguage() {
  try { return localStorage.getItem(LANGUAGE_KEY) ?? 'en' } catch { return 'en' }
}

export function setLanguage(language: string) {
  try { localStorage.setItem(LANGUAGE_KEY, language) } catch { /* preference persistence is best effort */ }
}

export function getVoiceConsent() {
  try { return localStorage.getItem(VOICE_CONSENT_KEY) !== 'false' } catch { return true }
}

export function setVoiceConsent(value: boolean) {
  try { localStorage.setItem(VOICE_CONSENT_KEY, String(value)) } catch { /* preference persistence is best effort */ }
}

export function loadWorkspace(mode: 'demo' | 'mine'): WorkspaceData {
  if (mode === 'demo') {
    const state = readState(DEMO_KEY, demoWorkspace())
    try { if (!localStorage.getItem(DEMO_KEY)) writeState(DEMO_KEY, state) } catch { /* continue with in-memory demo data */ }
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
  return { ...workspace, auditLogs: [{ ...entry, id: uid('audit'), createdAt: nowIso() }, ...workspace.auditLogs] }
}

export function calculateMetrics(workspace: WorkspaceData, start: string, end: string): DashboardMetrics {
  const validSales = workspace.sales.filter((sale) => sale.status === 'completed' && sale.saleDate >= start && sale.saleDate <= end)
  const validExpenses = workspace.expenses.filter((expense) => expense.status === 'completed' && expense.expenseDate >= start && expense.expenseDate <= end)
  const sales = validSales.reduce((sum, sale) => sum + sale.total, 0)
  const expenses = validExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const allHaveCost = validSales.length === 0 || validSales.every((sale) => sale.items.every((item) => item.unitCost !== null))
  const cogs = allHaveCost ? validSales.reduce((sum, sale) => sum + sale.items.reduce((lineSum, item) => lineSum + (item.unitCost ?? 0) * item.quantity, 0), 0) : null
  const grossProfit = cogs === null ? null : sales - cogs
  const inventoryProducts = workspace.products.filter((product) => !product.archived)
  const inventoryHasCosts = inventoryProducts.length === 0 || inventoryProducts.every((product) => product.purchaseCost !== null)
  const inventoryValue = inventoryHasCosts ? inventoryProducts.reduce((sum, product) => sum + product.stock * (product.purchaseCost ?? 0), 0) : null
  return {
    sales,
    expenses,
    cogs,
    grossProfit,
    netOperatingProfit: grossProfit === null ? null : grossProfit - expenses,
    inventoryValue,
    transactionCount: validSales.length + validExpenses.length,
    lowStockCount: inventoryProducts.filter((product) => product.stock <= product.minimumStock).length,
  }
}

export function createSale(workspace: WorkspaceData, input: { items: SaleItem[]; discount: number; paymentMethod: Sale['paymentMethod']; source: Sale['source']; saleDate?: string; note?: string }): { workspace: WorkspaceData; sale: Sale; error?: string } {
  const items = input.items.filter((item) => item.productName.trim() && item.quantity > 0 && item.unitPrice >= 0)
  if (!items.length) return { workspace, sale: {} as Sale, error: 'Add at least one valid sale item.' }
  for (const item of items) {
    if (item.productId) {
      const product = workspace.products.find((candidate) => candidate.id === item.productId)
      if (!product) return { workspace, sale: {} as Sale, error: 'That product is no longer available.' }
      if (product.stock < item.quantity) return { workspace, sale: {} as Sale, error: `Not enough stock for ${product.name}.` }
    }
  }
  const total = Math.max(0, items.reduce((sum, item) => sum + item.lineTotal, 0) - Math.max(0, input.discount))
  if (total <= 0) return { workspace, sale: {} as Sale, error: 'Sale total must be greater than zero.' }
  const sale: Sale = { id: uid('sale'), createdAt: nowIso(), saleDate: input.saleDate ?? todayIso(), items, discount: Math.max(0, input.discount), total, paymentMethod: input.paymentMethod, source: input.source, status: 'completed', note: input.note ?? '' }
  let products = workspace.products
  let movements = workspace.inventoryMovements
  for (const item of items) {
    if (item.productId) {
      products = products.map((product) => product.id === item.productId ? { ...product, stock: product.stock - item.quantity, updatedAt: nowIso() } : product)
      movements = [{ id: uid('move'), createdAt: nowIso(), productId: item.productId, productName: item.productName, type: 'sale', quantity: -item.quantity, reason: `Sale ${sale.id}`, source: input.source }, ...movements]
    }
  }
  const next = appendAudit({ ...workspace, products, inventoryMovements: movements, sales: [sale, ...workspace.sales] }, { entityType: 'sale', entityId: sale.id, action: 'created', detail: `Sale for ₹${sale.total}` })
  return { workspace: next, sale }
}

export function createExpense(workspace: WorkspaceData, input: Omit<Expense, 'id' | 'createdAt' | 'status'>): { workspace: WorkspaceData; expense: Expense; error?: string } {
  if (!Number.isFinite(input.amount) || input.amount <= 0) return { workspace, expense: {} as Expense, error: 'Expense amount must be greater than zero.' }
  const expense: Expense = { ...input, id: uid('expense'), createdAt: nowIso(), status: 'completed', description: input.description.trim() || 'Business expense' }
  const next = appendAudit({ ...workspace, expenses: [expense, ...workspace.expenses] }, { entityType: 'expense', entityId: expense.id, action: 'created', detail: `Expense for ₹${expense.amount}` })
  return { workspace: next, expense }
}

export function upsertProduct(workspace: WorkspaceData, input: Omit<Product, 'createdAt' | 'updatedAt'> & { id?: string }): { workspace: WorkspaceData; product: Product; error?: string } {
  if (!input.name.trim()) return { workspace, product: {} as Product, error: 'Product name is required.' }
  if (!Number.isFinite(input.sellingPrice) || input.sellingPrice < 0 || !Number.isFinite(input.stock) || input.stock < 0 || !Number.isFinite(input.minimumStock) || input.minimumStock < 0) return { workspace, product: {} as Product, error: 'Use valid non-negative product values.' }
  const existing = input.id ? workspace.products.find((product) => product.id === input.id) : undefined
  const product: Product = { ...input, id: existing?.id ?? uid('product'), name: input.name.trim(), category: input.category.trim() || 'General', sku: input.sku.trim(), createdAt: existing?.createdAt ?? nowIso(), updatedAt: nowIso() }
  const products = existing ? workspace.products.map((candidate) => candidate.id === product.id ? product : candidate) : [product, ...workspace.products]
  const next = appendAudit({ ...workspace, products }, { entityType: 'product', entityId: product.id, action: existing ? 'updated' : 'created', detail: `${existing ? 'Updated' : 'Added'} ${product.name}` })
  return { workspace: next, product }
}

export function addStock(workspace: WorkspaceData, input: { productId: string; quantity: number; reason: string; source: 'manual' | 'voice'; exceptional?: boolean }): { workspace: WorkspaceData; error?: string } {
  const product = workspace.products.find((candidate) => candidate.id === input.productId)
  if (!product) return { workspace, error: 'Choose a product first.' }
  if (!Number.isFinite(input.quantity) || input.quantity === 0) return { workspace, error: 'Enter a non-zero stock adjustment.' }
  if (product.stock + input.quantity < 0 && !input.exceptional) return { workspace, error: 'This adjustment would make stock negative. Confirm an exceptional adjustment to continue.' }
  const type = input.quantity > 0 ? 'purchase' : 'adjustment'
  const products = workspace.products.map((candidate) => candidate.id === product.id ? { ...candidate, stock: candidate.stock + input.quantity, updatedAt: nowIso() } : candidate)
  const movement: InventoryMovement = { id: uid('move'), createdAt: nowIso(), productId: product.id, productName: product.name, type, quantity: input.quantity, reason: input.reason.trim() || (type === 'purchase' ? 'Stock purchase' : 'Stock adjustment'), source: input.source }
  const next = appendAudit({ ...workspace, products, inventoryMovements: [movement, ...workspace.inventoryMovements] }, { entityType: 'inventory', entityId: movement.id, action: 'created', detail: `${movement.quantity > 0 ? 'Added' : 'Adjusted'} ${product.name}` })
  return { workspace: next }
}

export function voidSale(workspace: WorkspaceData, saleId: string): WorkspaceData {
  const sale = workspace.sales.find((candidate) => candidate.id === saleId)
  if (!sale || sale.status === 'voided') return workspace
  let products = workspace.products
  let movements = workspace.inventoryMovements
  for (const item of sale.items) {
    if (item.productId) {
      products = products.map((product) => product.id === item.productId ? { ...product, stock: product.stock + item.quantity, updatedAt: nowIso() } : product)
      movements = [{ id: uid('move'), createdAt: nowIso(), productId: item.productId, productName: item.productName, type: 'adjustment', quantity: item.quantity, reason: `Reversal for voided sale ${sale.id}`, source: 'manual' }, ...movements]
    }
  }
  return appendAudit({ ...workspace, products, inventoryMovements: movements, sales: workspace.sales.map((candidate) => candidate.id === saleId ? { ...candidate, status: 'voided' } : candidate) }, { entityType: 'sale', entityId: saleId, action: 'voided', detail: 'Sale voided and itemized stock restored' })
}

export function voidExpense(workspace: WorkspaceData, expenseId: string): WorkspaceData {
  return appendAudit({ ...workspace, expenses: workspace.expenses.map((expense) => expense.id === expenseId ? { ...expense, status: 'voided' } : expense) }, { entityType: 'expense', entityId: expenseId, action: 'voided', detail: 'Expense voided' })
}

export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value)
}

export function formatCompactMoney(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: value < 1000 ? 0 : 1, notation: value >= 100000 ? 'compact' : 'standard' }).format(value)
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}

export function getDates(key: 'today' | 'yesterday' | '7d' | '30d' | 'custom', customStart?: string, customEnd?: string) {
  const today = new Date()
  const iso = (date: Date) => date.toISOString().slice(0, 10)
  if (key === 'custom') return { start: customStart ?? iso(today), end: customEnd ?? iso(today) }
  if (key === 'yesterday') { const date = new Date(today); date.setDate(date.getDate() - 1); return { start: iso(date), end: iso(date) } }
  if (key === '7d' || key === '30d') { const start = new Date(today); start.setDate(start.getDate() - (key === '7d' ? 6 : 29)); return { start: iso(start), end: iso(today) } }
  return { start: iso(today), end: iso(today) }
}

export function seededProductSaleItem(product: Product): SaleItem {
  return { productId: product.id, productName: product.name, quantity: 1, unitPrice: product.sellingPrice, unitCost: product.purchaseCost, lineTotal: product.sellingPrice }
}

export function archiveProduct(workspace: WorkspaceData, productId: string): WorkspaceData {
  const product = workspace.products.find((candidate) => candidate.id === productId)
  if (!product) return workspace
  return appendAudit({ ...workspace, products: workspace.products.map((candidate) => candidate.id === productId ? { ...candidate, archived: true, updatedAt: nowIso() } : candidate) }, { entityType: 'product', entityId: productId, action: 'archived', detail: `Archived ${product.name}` })
}

export function productMatches(product: Product, query: string) {
  const needle = query.toLowerCase().trim()
  return !needle || [product.name, product.category, product.sku].some((value) => value.toLowerCase().includes(needle))
}
