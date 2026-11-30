import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowDownRight, Check, IndianRupee, Plus, Search, UserPlus, Users, WalletCards } from 'lucide-react'
import { formatDateTime, formatMoney, getCustomerBalances, localDateIso } from '../lib/storage'
import type { PaymentMethod, RecordSource, WorkspaceData } from '../lib/types'

interface CustomersViewProps {
  workspace: WorkspaceData
  t: (key: string) => string
  onSaveCustomer: (input: { id?: string; name: string; phone?: string; note?: string }) => boolean
  onRecordRepayment: (input: {
    customerId?: string
    customerName?: string
    amount: number
    method: Exclude<PaymentMethod, 'credit'>
    paymentDate?: string
    note?: string
    source: RecordSource
  }) => boolean
  onVoidRepayment: (id: string) => void
}

export function CustomersView({
  workspace,
  t,
  onSaveCustomer,
  onRecordRepayment,
  onVoidRepayment,
}: CustomersViewProps) {
  const [custForm, setCustForm] = useState({ name: '', phone: '', note: '' })
  const [repayForm, setRepayForm] = useState({
    customerId: '',
    amount: '',
    method: 'cash' as Exclude<PaymentMethod, 'credit'>,
    paymentDate: localDateIso(),
    note: '',
  })
  const [search, setSearch] = useState('')
  const balances = getCustomerBalances(workspace)
  const filteredBalances = balances.filter((b) =>
    `${b.customer.name} ${b.customer.phone}`.toLowerCase().includes(search.toLowerCase()),
  )
  const totalOutstanding = balances.reduce((sum, b) => sum + b.outstanding, 0)

  const submitCustomer = (e: FormEvent) => {
    e.preventDefault()
    if (onSaveCustomer(custForm)) {
      setCustForm({ name: '', phone: '', note: '' })
    }
  }

  const submitRepayment = (e: FormEvent) => {
    e.preventDefault()
    if (
      onRecordRepayment({
        customerId: repayForm.customerId,
        amount: Number(repayForm.amount),
        method: repayForm.method,
        paymentDate: repayForm.paymentDate,
        note: repayForm.note,
        source: 'manual',
      })
    ) {
      setRepayForm({ customerId: '', amount: '', method: 'cash', paymentDate: localDateIso(), note: '' })
    }
  }

  const recentPayments = [...workspace.creditPayments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <>
      <div className="page-header">
        <div>
          <div className="eyebrow">UDHAAR KHATA</div>
          <h1>{t('customers')}</h1>
          <p>Track credit sales, partial or full repayments, and exact outstanding customer balances.</p>
        </div>
        <div className="page-header-action">
          <div className="speech-status">
            <WalletCards size={15} /> Total pending: <strong>{formatMoney(totalOutstanding)}</strong>
          </div>
        </div>
      </div>

      <div className="inventory-top-grid">
        <section className="panel form-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">REPAYMENT</span>
              <h2>{t('recordRepayment')}</h2>
            </div>
            <IndianRupee size={18} className="panel-icon" />
          </div>
          <form onSubmit={submitRepayment}>
            <div className="form-grid">
              <div className="field wide">
                <label>
                  {t('customerName')} <span className="required">*</span>
                </label>
                <select
                  required
                  value={repayForm.customerId}
                  onChange={(e) => setRepayForm({ ...repayForm, customerId: e.target.value })}
                >
                  <option value="">{t('chooseCustomer')}</option>
                  {balances.map((b) => (
                    <option key={b.customer.id} value={b.customer.id}>
                      {b.customer.name} · {formatMoney(b.outstanding)} due
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>
                  {t('amount')} <span className="required">*</span>
                </label>
                <div className="currency-input">
                  <span>₹</span>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={repayForm.amount}
                    onChange={(e) => setRepayForm({ ...repayForm, amount: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="field">
                <label>{t('paymentMethod')}</label>
                <select
                  value={repayForm.method}
                  onChange={(e) =>
                    setRepayForm({ ...repayForm, method: e.target.value as Exclude<PaymentMethod, 'credit'> })
                  }
                >
                  <option value="cash">{t('cash')}</option>
                  <option value="upi">{t('upi')}</option>
                  <option value="card">{t('card')}</option>
                  <option value="other">{t('other')}</option>
                </select>
              </div>
              <div className="field">
                <label>{t('date')}</label>
                <input
                  type="date"
                  value={repayForm.paymentDate}
                  onChange={(e) => setRepayForm({ ...repayForm, paymentDate: e.target.value })}
                />
              </div>
              <div className="field">
                <label>{t('noteLabel')}</label>
                <input
                  value={repayForm.note}
                  onChange={(e) => setRepayForm({ ...repayForm, note: e.target.value })}
                  placeholder="Partial / full settlement"
                />
              </div>
            </div>
            <button className="primary-button" type="submit">
              <Check size={16} /> {t('recordRepayment')}
            </button>
          </form>
        </section>

        <section className="panel form-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">NEW CUSTOMER</span>
              <h2>{t('addCustomer')}</h2>
            </div>
            <UserPlus size={18} className="panel-icon" />
          </div>
          <form onSubmit={submitCustomer} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label>
                {t('customerName')} <span className="required">*</span>
              </label>
              <input
                required
                value={custForm.name}
                onChange={(e) => setCustForm({ ...custForm, name: e.target.value })}
                placeholder="e.g. Suresh Kirana"
              />
            </div>
            <div className="field">
              <label>{t('phoneCol')}</label>
              <input
                value={custForm.phone}
                onChange={(e) => setCustForm({ ...custForm, phone: e.target.value })}
                placeholder="10-digit mobile"
              />
            </div>
            <div className="field">
              <label>{t('noteLabel')}</label>
              <input
                value={custForm.note}
                onChange={(e) => setCustForm({ ...custForm, note: e.target.value })}
                placeholder="Regular monthly account"
              />
            </div>
            <button className="secondary-button" type="submit">
              <Plus size={16} /> {t('addCustomer')}
            </button>
          </form>
        </section>
      </div>

      <section className="panel history-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">BALANCES</span>
            <h2>{t('customerBalances')}</h2>
          </div>
          <div className="search-box">
            <Search size={15} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer…"
            />
          </div>
        </div>
        {filteredBalances.length ? (
          <div className="product-table">
            <div className="product-table-head">
              <span>{t('customerCol')}</span>
              <span>{t('creditSalesCol')}</span>
              <span>{t('repaidCol')}</span>
              <span>{t('outstandingBalance')}</span>
              <span> </span>
            </div>
            {filteredBalances.map((row) => (
              <div className="product-row" key={row.customer.id}>
                <span className="product-name-cell">
                  <span className="product-avatar">
                    <Users size={16} />
                  </span>
                  <span>
                    <strong>{row.customer.name}</strong>
                    <small>{row.customer.phone || row.customer.note || `Last activity ${row.lastActivityDate}`}</small>
                  </span>
                </span>
                <span>
                  <strong>{formatMoney(row.totalCreditSales)}</strong>
                  <small>total credit</small>
                </span>
                <span>
                  <strong>{formatMoney(row.totalRepaid)}</strong>
                  <small>received</small>
                </span>
                <span>
                  <strong className={row.outstanding > 0 ? 'stock-warning' : ''}>{formatMoney(row.outstanding)}</strong>
                  <small>{row.outstanding > 0 ? 'due' : 'settled'}</small>
                </span>
                <span className="product-actions">
                  {row.outstanding > 0 && (
                    <button
                      type="button"
                      className="table-action"
                      onClick={() =>
                        setRepayForm((prev) => ({
                          ...prev,
                          customerId: row.customer.id,
                          amount: String(row.outstanding),
                        }))
                      }
                    >
                      Settle
                    </button>
                  )}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">
              <Users size={22} />
            </span>
            <strong>{t('noCustomersYet')}</strong>
            <p>Add a customer or record a credit (udhaar) sale to track balances automatically.</p>
          </div>
        )}
      </section>

      <section className="panel history-panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">REPAYMENT LOG</span>
            <h2>{t('creditPaymentHistory')}</h2>
          </div>
        </div>
        {recentPayments.length ? (
          <div className="expense-table">
            {recentPayments.map((payment) => (
              <div
                className={`expense-row ${payment.status === 'voided' ? 'is-voided' : ''}`}
                key={payment.id}
              >
                <span className="activity-icon sale">
                  <ArrowDownRight size={17} />
                </span>
                <span className="activity-main">
                  <strong>{payment.customerName}</strong>
                  <small>
                    {formatDateTime(payment.createdAt)} · {t(payment.method)} · {payment.source === 'voice' ? t('voice') : t('manual')}
                    {payment.note ? ` · ${payment.note}` : ''}
                  </small>
                </span>
                <span className="receipt-ref">{payment.paymentDate}</span>
                <span className="activity-amount sale">+{formatMoney(payment.amount)}</span>
                <span>
                  {payment.status === 'completed' ? (
                    <button type="button" className="table-action" onClick={() => onVoidRepayment(payment.id)}>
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
          <p className="muted-copy">{t('noRepaymentsYet')}</p>
        )}
      </section>
    </>
  )
}
