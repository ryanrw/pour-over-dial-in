import type { InputHTMLAttributes, ReactNode } from 'react'

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'prefix'> {
  label: string
  value: string
  onChange: (value: string) => void
  prefix?: ReactNode
  suffix?: ReactNode
  hint?: ReactNode
}

export function Field({ label, value, onChange, prefix, suffix, hint, ...rest }: FieldProps) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className="input-wrap">
        {prefix && <span className="affix">{prefix}</span>}
        <input value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
        {suffix && <span className="affix">{suffix}</span>}
      </span>
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

interface TextAreaProps {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
}

export function TextArea({ label, value, onChange, placeholder, rows = 3 }: TextAreaProps) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <textarea
        value={value}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

export interface Option<T> {
  value: T
  label: string
}

interface SegmentedProps<T> {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

/** Pick exactly one, e.g. hot / iced. */
export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? 'on' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

interface ChoiceProps<T> {
  label: string
  sublabel?: string
  options: Option<T>[]
  value: T | null
  onChange: (value: T | null) => void
  /** words under the two ends of the row, e.g. "thin ↔ heavy" */
  ends?: [string, string]
  hint?: string
  /** when a heading above already names it; the label is still read out */
  hideLabel?: boolean
  className?: string
}

/** A row of buttons for one attribute; may be left empty. */
export function Choice<T extends string | number>({
  label,
  sublabel,
  options,
  value,
  onChange,
  ends,
  hint,
  hideLabel,
  className = '',
}: ChoiceProps<T>) {
  return (
    <div className={`choice ${className}`}>
      {!hideLabel && (
        <div className="choice-label">
          {label}
          {sublabel && <small>{sublabel}</small>}
        </div>
      )}
      <div className="choice-options" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            className={value === o.value ? 'on' : ''}
            // tapping the selected option again clears it
            onClick={() => onChange(value === o.value ? null : o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
      {ends && (
        <div className="choice-ends">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </div>
      )}
      {hint && <p className="choice-hint">{hint}</p>}
    </div>
  )
}

interface ChipPickerProps {
  label: string
  options: Option<string>[]
  value: string[]
  onChange: (value: string[]) => void
  /** flaws are marked in red */
  tone?: 'flaw'
}

/** Tick any number of chips. */
export function ChipPicker({ label, options, value, onChange, tone }: ChipPickerProps) {
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])
  return (
    <div className={`chip-picker ${tone ?? ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value.includes(o.value)}
          className={value.includes(o.value) ? 'on' : ''}
          onClick={() => toggle(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
