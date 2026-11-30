import {
  calculateMetrics,
  formatMoney,
  getCustomerBalances,
  getDates,
  localDateIso,
  offsetLocalDateIso,
} from './storage'
import type { BusinessInsight, LanguageCode, WorkspaceData } from './types'

export function generateBusinessInsights(workspace: WorkspaceData): BusinessInsight[] {
  const insights: BusinessInsight[] = []
  const activeProducts = workspace.products.filter((p) => !p.archived)

  // 1. Low stock & approaching low stock
  const lowStock = activeProducts.filter((p) => p.stock <= p.minimumStock)
  const approaching = activeProducts.filter((p) => p.stock > p.minimumStock && p.stock <= p.minimumStock * 1.25 + 1)
  if (lowStock.length > 0) {
    insights.push({
      id: 'low-stock',
      tone: 'warning',
      title: `${lowStock.length} product${lowStock.length > 1 ? 's' : ''} low on stock`,
      detail: lowStock.map((p) => `${p.name} (${p.stock} left, min ${p.minimumStock})`).join(' · '),
      actionView: 'inventory',
    })
  } else if (approaching.length > 0) {
    insights.push({
      id: 'approaching-stock',
      tone: 'info',
      title: `${approaching.length} product${approaching.length > 1 ? 's' : ''} nearing reorder level`,
      detail: approaching.map((p) => `${p.name} (${p.stock} left)`).join(' · '),
      actionView: 'inventory',
    })
  }

  // 2. Top selling product (last 30 days)
  const start30 = offsetLocalDateIso(29)
  const today = localDateIso()
  const top = getTopProducts(workspace, start30, today)
  if (top.length > 0) {
    const leader = top[0]
    insights.push({
      id: 'top-seller',
      tone: 'positive',
      title: `Top seller: ${leader.productName}`,
      detail: `${leader.quantity} units sold totaling ${formatMoney(leader.revenue)} in the last 30 days.`,
      actionView: 'sales',
    })
  }

  // 3. Expense trend (last 7 days vs prior 7 days)
  const recentStart = offsetLocalDateIso(6)
  const prevStart = offsetLocalDateIso(13)
  const prevEnd = offsetLocalDateIso(7)
  const trend = getExpenseTrends(workspace, recentStart, today, prevStart, prevEnd)
  if (trend.increasing.length > 0) {
    const topInc = trend.increasing[0]
    insights.push({
      id: 'increasing-expense',
      tone: 'warning',
      title: `Rising ${topInc.category} expenses`,
      detail: `${formatMoney(topInc.recent)} in the last 7 days vs ${formatMoney(topInc.previous)} in the prior 7 days.`,
      actionView: 'expenses',
    })
  }

  // 4. Outstanding customer credit
  const balances = getCustomerBalances(workspace).filter((b) => b.outstanding > 0)
  if (balances.length > 0) {
    const totalDue = balances.reduce((s, b) => s + b.outstanding, 0)
    insights.push({
      id: 'credit-due',
      tone: 'info',
      title: `${formatMoney(totalDue)} pending customer credit`,
      detail: `${balances.length} customer${balances.length > 1 ? 's' : ''}: ${balances
        .slice(0, 3)
        .map((b) => `${b.customer.name} (${formatMoney(b.outstanding)})`)
        .join(', ')}.`,
      actionView: 'customers',
    })
  }

  // 5. Missing purchase costs preventing profit calculation
  const missingCosts = activeProducts.filter((p) => p.purchaseCost === null)
  if (missingCosts.length > 0) {
    insights.push({
      id: 'missing-costs',
      tone: 'info',
      title: 'Purchase cost missing on some items',
      detail: `Add purchase cost for ${missingCosts.slice(0, 2).map((p) => p.name).join(', ')} to unlock exact gross profit.`,
      actionView: 'inventory',
    })
  }

  return insights
}

export function getTopProducts(workspace: WorkspaceData, start: string, end: string) {
  const map = new Map<string, { productName: string; quantity: number; revenue: number }>()
  for (const sale of workspace.sales) {
    if (sale.status !== 'completed' || sale.saleDate < start || sale.saleDate > end) continue
    for (const item of sale.items) {
      if (!item.productId && item.productName === 'Quick counter sale') continue
      const key = item.productId ?? item.productName.toLowerCase()
      const current = map.get(key) ?? { productName: item.productName, quantity: 0, revenue: 0 }
      current.quantity += item.quantity
      current.revenue += item.lineTotal
      map.set(key, current)
    }
  }
  return Array.from(map.values()).sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
}

export function getExpenseTrends(
  workspace: WorkspaceData,
  recentStart: string,
  recentEnd: string,
  prevStart: string,
  prevEnd: string,
) {
  const recentMap = new Map<string, number>()
  const prevMap = new Map<string, number>()
  for (const exp of workspace.expenses) {
    if (exp.status !== 'completed') continue
    if (exp.expenseDate >= recentStart && exp.expenseDate <= recentEnd) {
      recentMap.set(exp.category, (recentMap.get(exp.category) ?? 0) + exp.amount)
    } else if (exp.expenseDate >= prevStart && exp.expenseDate <= prevEnd) {
      prevMap.set(exp.category, (prevMap.get(exp.category) ?? 0) + exp.amount)
    }
  }
  const increasing: { category: string; recent: number; previous: number; delta: number }[] = []
  for (const [category, recent] of recentMap.entries()) {
    const previous = prevMap.get(category) ?? 0
    if (recent > previous && recent > 0) {
      increasing.push({ category, recent, previous, delta: recent - previous })
    }
  }
  increasing.sort((a, b) => b.delta - a.delta)
  return { increasing, recentMap }
}

export function periodLabel(periodKey: 'today' | 'yesterday' | '7d' | '30d', language: LanguageCode): string {
  const labels: Record<'today' | 'yesterday' | '7d' | '30d', Record<'en' | 'hi' | 'te', string>> = {
    today: { en: 'today', hi: 'आज', te: 'ఈ రోజు' },
    yesterday: { en: 'yesterday', hi: 'कल', te: 'నిన్న' },
    '7d': { en: 'the last 7 days', hi: 'पिछले 7 दिनों', te: 'గత 7 రోజులలో' },
    '30d': { en: 'the last 30 days', hi: 'पिछले 30 दिनों', te: 'గత 30 రోజులలో' },
  }
  const lang = language === 'hi' || language === 'te' ? language : 'en'
  return labels[periodKey][lang]
}

export function answerPeriodSummary(
  workspace: WorkspaceData,
  periodKey: 'today' | 'yesterday' | '7d' | '30d',
  language: LanguageCode,
): string {
  const { start, end } = getDates(periodKey)
  const metrics = calculateMetrics(workspace, start, end)
  const label = periodLabel(periodKey, language)
  const lowCount = metrics.lowStockCount

  if (language === 'hi') {
    const profitBit =
      metrics.netOperatingProfit !== null
        ? ` शुद्ध संचालन लाभ ${formatMoney(metrics.netOperatingProfit)} है।`
        : ` खर्च घटाने के बाद शुद्ध राशि ${formatMoney(metrics.netAfterExpenses)} है।`
    return `${label} की कुल बिक्री ${formatMoney(metrics.sales)} और खर्च ${formatMoney(metrics.expenses)} हैं।${profitBit} अभी ${lowCount} उत्पाद कम स्टॉक में हैं।`
  }
  if (language === 'te') {
    const profitBit =
      metrics.netOperatingProfit !== null
        ? ` నికర ఆపరేటింగ్ లాభం ${formatMoney(metrics.netOperatingProfit)}.`
        : ` ఖర్చుల తర్వాత నికర మొత్తం ${formatMoney(metrics.netAfterExpenses)}.`
    return `${label} మొత్తం అమ్మకాలు ${formatMoney(metrics.sales)}, ఖర్చులు ${formatMoney(metrics.expenses)}.${profitBit} తక్కువ స్టాక్‌లో ${lowCount} ఉత్పత్తులు ఉన్నాయి.`
  }

  const profitNote =
    metrics.netOperatingProfit !== null
      ? `Net operating profit (after COGS & expenses) is ${formatMoney(metrics.netOperatingProfit)}.`
      : `Net amount after these recorded expenses is ${formatMoney(metrics.netAfterExpenses)} (add purchase costs to all sold items for accounting profit).`
  return `Your total sales for ${label} are ${formatMoney(metrics.sales)}. Recorded expenses are ${formatMoney(metrics.expenses)}. ${profitNote} ${lowCount ? `${lowCount} item${lowCount > 1 ? 's are' : ' is'} low on stock.` : 'All stock levels look healthy.'}`
}

export function answerProfitQuery(
  workspace: WorkspaceData,
  periodKey: 'today' | 'yesterday' | '7d' | '30d',
  language: LanguageCode,
): string {
  const { start, end } = getDates(periodKey)
  const metrics = calculateMetrics(workspace, start, end)
  const label = periodLabel(periodKey, language)

  if (metrics.grossProfit !== null && metrics.netOperatingProfit !== null && metrics.cogs !== null) {
    if (language === 'hi') {
      return `${label}: बिक्री ${formatMoney(metrics.sales)}, खरीद लागत (COGS) ${formatMoney(metrics.cogs)}, सकल लाभ ${formatMoney(metrics.grossProfit)}, खर्च ${formatMoney(metrics.expenses)}, और शुद्ध लाभ ${formatMoney(metrics.netOperatingProfit)} है।`
    }
    if (language === 'te') {
      return `${label}: అమ్మకాలు ${formatMoney(metrics.sales)}, కొనుగోలు ఖర్చు (COGS) ${formatMoney(metrics.cogs)}, స్థూల లాభం ${formatMoney(metrics.grossProfit)}, ఖర్చులు ${formatMoney(metrics.expenses)}, నికర లాభం ${formatMoney(metrics.netOperatingProfit)}.`
    }
    return `For ${label}: sales are ${formatMoney(metrics.sales)}, cost of goods sold is ${formatMoney(metrics.cogs)}, gross profit is ${formatMoney(metrics.grossProfit)}, expenses are ${formatMoney(metrics.expenses)}, and net operating profit is ${formatMoney(metrics.netOperatingProfit)}.`
  }

  if (language === 'hi') {
    return `${label} की बिक्री ${formatMoney(metrics.sales)} और खर्च ${formatMoney(metrics.expenses)} हैं (अंतर ${formatMoney(metrics.netAfterExpenses)})। कुछ बिक्री में खरीद लागत उपलब्ध नहीं है, इसलिए सटीक लेखा लाभ अभी गणना नहीं हो सकता।`
  }
  if (language === 'te') {
    return `${label} అమ్మకాలు ${formatMoney(metrics.sales)}, ఖర్చులు ${formatMoney(metrics.expenses)} (ఖర్చుల తర్వాత మిగులు ${formatMoney(metrics.netAfterExpenses)}). కొన్ని అమ్మకాలకు కొనుగోలు ధర లేనందున ఖచ్చితమైన లాభం లెక్కించలేము.`
  }
  return `For ${label}, sales are ${formatMoney(metrics.sales)} and expenses are ${formatMoney(metrics.expenses)}, leaving ${formatMoney(metrics.netAfterExpenses)} after expenses. Exact accounting profit is unavailable because some sales are unitemized or missing product purchase cost.`
}
