import { useRef, type KeyboardEvent, type ReactNode } from 'react'

/**
 * One choice of a few, as a radiogroup with one Tab stop: arrow keys move and choose, Home and
 * End jump. The band's Layout switch and each row of its Display menu are this one group. A
 * disabled group keeps showing its choice, and takes neither focus nor a press.
 */
export function ChoiceGroup<Value extends string>({ label, className, options, value, disabled, tick, onChoose }: {
  label: string
  className: string
  options: ReadonlyArray<{ value: Value; label: string }>
  value: Value
  disabled?: boolean
  /** Drawn in the chosen one, so it is told by shape as well as by colour. */
  tick?: ReactNode
  onChoose: (value: Value) => void
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const select = (at: number) => {
    const next = options[at]
    if (!next || next.value === value) return
    onChoose(next.value)
    refs.current[at]?.focus()
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const at = options.findIndex(option => option.value === value)
    const next = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (at + 1) % options.length
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (at - 1 + options.length) % options.length
        : e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : undefined
    if (next === undefined) return
    e.preventDefault()
    select(next)
  }

  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={className}>
      {options.map((option, i) => {
        const chosen = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            ref={(el) => {
              refs.current[i] = el
            }}
            role="radio"
            aria-checked={chosen}
            disabled={disabled}
            tabIndex={chosen ? 0 : -1}
            onClick={() => { if (!chosen) onChoose(option.value) }}
          >
            {chosen && tick}
            <span>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
