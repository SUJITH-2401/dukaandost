import { Mic, Play, RotateCcw, Sparkles } from 'lucide-react'
import { languages } from '../lib/i18n'
import {
  buildGuidancePrompt,
  CHECK_OPTION_IDS,
  getGuidedLangPack,
  GUIDED_ACTION_SCHEMAS,
} from '../lib/voice'
import type {
  CheckOptionId,
  ControlSubOptionId,
  GuidedActionId,
  StructuredTemplate,
  StructuredUiCopy,
} from '../lib/voice'
import type { LanguageCode, Product } from '../lib/types'

interface GuidedActionBuilderProps {
  actionId: GuidedActionId
  onSelectAction: (id: GuidedActionId) => void
  language: LanguageCode
  formatCopy: StructuredUiCopy
  templates: StructuredTemplate[]
  values: Record<string, string>
  onChangeValues: (patch: Record<string, string>) => void
  onSubmitCommand: (cmd: string) => void
  onStartGuidedVoice: (promptText: string) => void
  onClearFields: () => void
  products: Product[]
}

const EXPENSE_CATEGORIES = [
  'rent',
  'electricity',
  'transportation',
  'staff',
  'purchases',
  'packaging',
  'maintenance',
  'internet',
  'other',
] as const

const VIEW_CHOICES = ['overview', 'sales', 'inventory', 'expenses', 'customers', 'assistant', 'settings'] as const

export function buildCommandFromFields(actionId: GuidedActionId, values: Record<string, string>): string {
  const clean = (k: string) => (values[k] ?? '').trim()
  switch (actionId) {
    case 'sale': {
      const parts = ['action sale']
      if (clean('item')) parts.push(`item ${clean('item')}`)
      if (clean('qty')) parts.push(`qty ${clean('qty')}`)
      if (clean('price')) parts.push(`price ${clean('price')}`)
      if (clean('payment')) parts.push(`payment ${clean('payment')}`)
      if (clean('customer')) parts.push(`customer ${clean('customer')}`)
      return parts.join(', ')
    }
    case 'expense': {
      const parts = ['action expense']
      parts.push(`category ${clean('category') || 'other'}`)
      if (clean('amount')) parts.push(`amount ${clean('amount')}`)
      if (clean('note')) parts.push(`note ${clean('note')}`)
      return parts.join(', ')
    }
    case 'new_item': {
      const parts = ['action new item']
      if (clean('item')) parts.push(`item ${clean('item')}`)
      if (clean('qty')) parts.push(`qty ${clean('qty')}`)
      if (clean('price')) parts.push(`price ${clean('price')}`)
      if (clean('cost')) parts.push(`cost ${clean('cost')}`)
      return parts.join(', ')
    }
    case 'stock': {
      const parts = ['action stock']
      if (clean('item')) parts.push(`item ${clean('item')}`)
      if (clean('qty')) parts.push(`qty ${clean('qty')}`)
      return parts.join(', ')
    }
    case 'update_price': {
      const parts = ['action price']
      if (clean('item')) parts.push(`item ${clean('item')}`)
      if (clean('cost')) parts.push(`cost price ${clean('cost')}`)
      if (clean('price')) parts.push(`selling price ${clean('price')}`)
      return parts.join(', ')
    }
    case 'customer': {
      const parts = ['action customer']
      if (clean('name')) parts.push(`name ${clean('name')}`)
      if (clean('phone')) parts.push(`phone ${clean('phone')}`)
      return parts.join(', ')
    }
    case 'repayment': {
      const parts = ['action Udar']
      if (clean('customer')) parts.push(`customer ${clean('customer')}`)
      if (clean('amount')) parts.push(`amount ${clean('amount')}`)
      if (clean('payment')) parts.push(`payment ${clean('payment')}`)
      return parts.join(', ')
    }
    case 'check': {
      const target = clean('target')
      if (!target) return 'action check'
      const item = clean('item')
      return item ? `action check ${target} ${item}` : `action check ${target}`
    }
    case 'control': {
      const sub = clean('controlSub')
      const val = clean('controlVal')
      if (!sub) return 'action control'
      if (sub === 'undo') return 'action control undo'
      return val ? `action control ${sub} ${val}` : `action control ${sub}`
    }
  }
}

export function GuidedActionBuilder({
  actionId,
  onSelectAction,
  language,
  formatCopy,
  templates,
  values,
  onChangeValues,
  onSubmitCommand,
  onStartGuidedVoice,
  onClearFields,
  products,
}: GuidedActionBuilderProps) {
  const pack = getGuidedLangPack(language)
  const schema = GUIDED_ACTION_SCHEMAS.find((s) => s.id === actionId) ?? GUIDED_ACTION_SCHEMAS[0]
  const activeTemplate = templates.find((tpl) => tpl.id === actionId) ?? templates[0]
  const activeProducts = products.filter((p) => !p.archived)
  const previewCommand = buildCommandFromFields(actionId, values)

  const submitForm = () => {
    onSubmitCommand(previewCommand)
  }

  return (
    <div className="structured-guide">
      <div className="structured-guide-head">
        <div className="guided-header-row">
          <div>
            <strong>
              {formatCopy.requiredHeader}
            </strong>
            <div className="guided-subhint">{pack.panelSubtitle}</div>
          </div>
          <button
            type="button"
            className="guided-voice-btn"
            onClick={() => onStartGuidedVoice(buildGuidancePrompt(actionId, language))}
          >
            <Mic size={14} /> {pack.guideVoiceBtn}
          </button>
        </div>

        <div className="structured-tabs" role="group" aria-label="Command actions">
          {GUIDED_ACTION_SCHEMAS.map((item) => (
            <button
              type="button"
              key={item.id}
              className={actionId === item.id ? 'active' : ''}
              onClick={() => onSelectAction(item.id)}
            >
              {pack.actionTitles[item.id]}
            </button>
          ))}
        </div>
      </div>

      <div className="guided-card" data-testid="guided-action-card">
        <div className="guided-action-badge">
          <Sparkles size={13} />
          <span>
            {pack.actionFieldLabel}: <strong>{pack.actionKeywords[actionId]}</strong>
          </span>
          <small>{pack.anyOrderHint}</small>
        </div>

        {actionId === 'check' ? (
          <div className="guided-check-area">
            <div className="guided-option-pills" role="group" aria-label="Check options">
              {CHECK_OPTION_IDS.map((opt: CheckOptionId) => (
                <button
                  type="button"
                  key={opt}
                  className={values.target === opt ? 'active' : ''}
                  onClick={() => {
                    onChangeValues({ target: opt })
                    const itemFilter = (values.item ?? '').trim()
                    onSubmitCommand(itemFilter ? `action check ${opt} ${itemFilter}` : `action check ${opt}`)
                  }}
                >
                  {pack.checkOptions[opt]}
                </button>
              ))}
            </div>
            <div className="guided-field-row" style={{ marginTop: 8 }}>
              <label>
                <span>
                  {pack.fieldLabels.item} <small>{pack.optionalTag}</small>
                </span>
                <input
                  list="dd-guided-products"
                  value={values.item ?? ''}
                  onChange={(e) => onChangeValues({ item: e.target.value })}
                  placeholder={pack.fieldLabels.item}
                />
              </label>
            </div>
          </div>
        ) : actionId === 'control' ? (
          <div className="guided-control-area">
            <div className="guided-control-subs" role="group" aria-label="Control options">
              {(['open', 'language', 'mode', 'undo'] as ControlSubOptionId[]).map((sub) => (
                <button
                  type="button"
                  key={sub}
                  className={values.controlSub === sub ? 'active' : ''}
                  onClick={() => onChangeValues({ controlSub: sub, controlVal: '' })}
                >
                  <strong>{pack.controlOptions[sub].title}</strong>
                  <span>{pack.controlOptions[sub].hint}</span>
                </button>
              ))}
            </div>

            {values.controlSub === 'open' && (
              <div className="guided-option-pills" style={{ marginTop: 8 }}>
                {VIEW_CHOICES.map((view) => (
                  <button
                    type="button"
                    key={view}
                    className={values.controlVal === view ? 'active' : ''}
                    onClick={() => {
                      onChangeValues({ controlVal: view })
                      onSubmitCommand(`action control open ${view}`)
                    }}
                  >
                    {view}
                  </button>
                ))}
              </div>
            )}

            {values.controlSub === 'language' && (
              <div className="guided-option-pills" style={{ marginTop: 8 }}>
                {languages.map((langMeta) => (
                  <button
                    type="button"
                    key={langMeta.code}
                    className={values.controlVal === langMeta.code ? 'active' : ''}
                    onClick={() => {
                      onChangeValues({ controlVal: langMeta.code })
                      onSubmitCommand(`action control language ${langMeta.code}`)
                    }}
                  >
                    {langMeta.native}
                  </button>
                ))}
              </div>
            )}

            {values.controlSub === 'mode' && (
              <div className="guided-option-pills" style={{ marginTop: 8 }}>
                {(['demo', 'mine'] as const).map((m) => (
                  <button
                    type="button"
                    key={m}
                    className={values.controlVal === m ? 'active' : ''}
                    onClick={() => {
                      onChangeValues({ controlVal: m })
                      onSubmitCommand(`action control mode ${m}`)
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}

            {values.controlSub === 'undo' && (
              <div className="guided-undo-note">
                <span>{pack.controlUndoHint}</span>
                <button type="button" className="primary-button" onClick={() => onSubmitCommand('action control undo')}>
                  <RotateCcw size={13} /> {pack.controlOptions.undo.title}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="guided-fields-grid">
            {schema.fields.map((field) => {
              const hintText = pack.fieldHints[field.key]
              const labelText =
                actionId === 'update_price' && (field.key === 'cost' || field.key === 'price') && hintText
                  ? hintText
                  : actionId === 'stock' && field.key === 'qty' && hintText
                    ? `${pack.fieldLabels[field.key]} (${hintText})`
                    : pack.fieldLabels[field.key]
              if (field.kind === 'payment' || field.kind === 'udhar-payment') {
                const methods =
                  field.kind === 'udhar-payment'
                    ? (['cash', 'upi', 'card'] as const)
                    : (['cash', 'upi', 'card', 'credit'] as const)
                return (
                  <div className="guided-field" key={field.key}>
                    <span className="guided-field-label">
                      {labelText} {hintText ? <small>({hintText})</small> : null}
                    </span>
                    <div className="guided-mini-pills">
                      {methods.map((m) => (
                        <button
                          type="button"
                          key={m}
                          className={values.payment === m ? 'active' : ''}
                          onClick={() => onChangeValues({ payment: values.payment === m ? '' : m })}
                        >
                          {pack.payments[m]}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              }

              if (field.kind === 'category') {
                return (
                  <label className="guided-field" key={field.key}>
                    <span className="guided-field-label">{labelText}</span>
                    <select
                      value={values.category ?? 'transportation'}
                      onChange={(e) => onChangeValues({ category: e.target.value })}
                    >
                      {EXPENSE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                )
              }

              return (
                <label className="guided-field" key={field.key}>
                  <span className="guided-field-label">
                    {labelText}{' '}
                    {!field.required && <small>{pack.optionalTag}</small>}
                  </span>
                  <input
                    list={field.key === 'item' ? 'dd-guided-products' : undefined}
                    type={field.kind === 'number' ? 'number' : 'text'}
                    step={field.kind === 'number' ? '0.01' : undefined}
                    value={values[field.key] ?? ''}
                    onChange={(e) => onChangeValues({ [field.key]: e.target.value })}
                    placeholder={hintText ?? labelText}
                  />
                </label>
              )
            })}
          </div>
        )}

        <datalist id="dd-guided-products">
          {activeProducts.map((p) => (
            <option key={p.id} value={p.name} />
          ))}
        </datalist>

        <div className="guided-footer-actions">
          <code className="guided-command-preview">{previewCommand}</code>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="ghost-button" onClick={onClearFields}>
              {pack.clearBtn}
            </button>
            <button type="button" className="primary-button" onClick={submitForm}>
              <Play size={13} /> {pack.runActionBtn}
            </button>
          </div>
        </div>
      </div>

      <div className="structured-syntax">
        <code>
          {formatCopy.formatPrefix} {activeTemplate.syntax}
        </code>
        <div style={{ marginTop: 4, fontSize: 11, color: '#64748b', fontWeight: 600 }}>{activeTemplate.spoken}</div>
      </div>
    </div>
  )
}
