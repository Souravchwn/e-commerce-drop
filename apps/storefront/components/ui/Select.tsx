'use client'

import { useEffect, useId, useRef, useState } from 'react'

export interface SelectOption { value: string; label: string; disabled?: boolean }

/**
 * A styled drop-down that replaces the browser's own <select>.
 * Works inside a form (posts `name` through a hidden input), controlled or uncontrolled.
 * Keyboard: arrows, Home/End, Enter/Space, Escape, and type-ahead.
 */
export default function Select({
  name, options, value, defaultValue, onChange, id, ariaLabel, className = '', disabled, submitOnChange, placeholder,
}: {
  name?: string
  options: SelectOption[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  id?: string
  ariaLabel?: string
  className?: string
  disabled?: boolean
  /** Submit the surrounding form as soon as a choice is made (for filters). */
  submitOnChange?: boolean
  placeholder?: string
}) {
  const auto = useId()
  const uid = id ?? auto
  const listId = `${uid}-list`
  const [inner, setInner] = useState(defaultValue ?? options.find((o) => !o.disabled)?.value ?? '')
  const current = value ?? inner
  const selected = options.find((o) => o.value === current)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [up, setUp] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const hidden = useRef<HTMLInputElement>(null)
  const typed = useRef({ s: '', t: 0 })

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  useEffect(() => {
    if (open) document.getElementById(`${uid}-o${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, uid])

  function openList() {
    if (disabled) return
    const r = btn.current?.getBoundingClientRect()
    setUp(!!r && window.innerHeight - r.bottom < 280 && r.top > window.innerHeight - r.bottom)
    setActive(Math.max(0, options.findIndex((o) => o.value === current)))
    setOpen(true)
  }

  function choose(i: number) {
    const o = options[i]
    if (!o || o.disabled) return
    setInner(o.value)
    setOpen(false)
    btn.current?.focus()
    onChange?.(o.value)
    if (submitOnChange) {
      // Wait for the hidden input to take the new value before submitting.
      requestAnimationFrame(() => hidden.current?.form?.requestSubmit())
    }
  }

  function step(from: number, dir: 1 | -1) {
    let i = from
    for (let n = 0; n < options.length; n++) {
      i = (i + dir + options.length) % options.length
      if (!options[i].disabled) return i
    }
    return from
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'Tab') { setOpen(false); return }
    if (e.key === 'Escape') { if (open) { e.preventDefault(); setOpen(false) } return }
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openList() }
      return
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => step(a, 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => step(a, -1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(step(-1, 1)) }
    else if (e.key === 'End') { e.preventDefault(); setActive(step(0, -1)) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active) }
    else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      const t = typed.current
      const now = Date.now()
      t.s = now - t.t > 600 ? e.key.toLowerCase() : t.s + e.key.toLowerCase()
      t.t = now
      const hit = options.findIndex((o) => !o.disabled && o.label.toLowerCase().replace(/^[—\s]+/, '').startsWith(t.s))
      if (hit >= 0) setActive(hit)
    }
  }

  return (
    <div ref={root} className="relative">
      {name && <input ref={hidden} type="hidden" name={name} value={current} />}
      <button
        ref={btn}
        id={uid}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        aria-activedescendant={open ? `${uid}-o${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKey}
        className={`flex w-full items-center justify-between gap-3 bg-transparent border border-s-border px-3 py-2.5 text-left text-sm text-s-fg
          focus:outline-none focus-visible:border-s-fg hover:border-s-fg transition-colors disabled:opacity-60 disabled:hover:border-s-border ${open ? 'border-s-fg' : ''} ${className}`}
      >
        <span className={`truncate ${selected ? '' : 'text-s-muted'}`}>{selected?.label ?? placeholder ?? 'Choose…'}</span>
        <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"
          className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}><path d="m2 4.5 4 4 4-4" /></svg>
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          tabIndex={-1}
          className={`absolute z-50 left-0 min-w-full w-max max-w-[min(24rem,90vw)] max-h-64 overflow-auto border border-s-fg bg-s-bg shadow-lg py-1
            ${up ? 'bottom-full mb-1' : 'top-full mt-1'}`}
        >
          {options.map((o, i) => {
            const on = o.value === current
            return (
              <li
                key={o.value}
                id={`${uid}-o${i}`}
                role="option"
                aria-selected={on}
                aria-disabled={o.disabled || undefined}
                onPointerEnter={() => !o.disabled && setActive(i)}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                className={`flex items-center justify-between gap-6 px-3 py-2 text-sm cursor-pointer
                  ${o.disabled ? 'text-s-muted opacity-50 cursor-not-allowed' : ''}
                  ${i === active && !o.disabled ? 'bg-s-bg-sub' : ''} ${on ? 'font-semibold' : ''}`}
              >
                <span>{o.label}</span>
                {on && <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m2 6.5 2.5 2.5L10 3.5" /></svg>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
