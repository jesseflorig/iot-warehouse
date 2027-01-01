import { useState, useRef, useEffect } from 'react'
import { Icon } from '../art/art.tsx'
import { tagGroup, tagKey, uniqueTags, type Product } from '../../shared/model.ts'

export function TagFilter({
  items,
  selected,
  change,
}: {
  items: Product[]
  selected: string[]
  change: (tags: string[]) => void
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const needle = tagKey(query)
  const used = new Set(selected.map(tagKey))
  const options = uniqueTags(items.flatMap((p) => p.tags.split(',')))
    .filter((t) => !used.has(tagKey(t)) && tagKey(t).includes(needle))
    .sort(
      (a, b) =>
        Number(tagKey(b).startsWith(needle)) - Number(tagKey(a).startsWith(needle)) ||
        a.localeCompare(b),
    )
  const active = options[index]
  useEffect(() => {
    if (open && active)
      document.getElementById('tag-option-' + index)?.scrollIntoView?.({ block: 'nearest' })
  }, [open, index, active])
  function apply(tags: string[]) {
    setQuery('')
    setIndex(0)
    input.current?.focus()
    setOpen(false)
    change(tags)
  }
  return (
    <div
      className="tag-filter"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) event.preventDefault()
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        input.current?.focus()
        setOpen(!open)
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setOpen(false)
          setQuery('')
          setIndex(0)
        }
      }}
    >
      <Icon name="tag" />
      {selected.map((t) => (
        <button
          className="selected-tag"
          key={t}
          aria-label={'Remove tag ' + t}
          onClick={() => apply(selected.filter((s) => s !== t))}
        >
          <code data-tag={tagGroup(t)}>{t} ×</code>
        </button>
      ))}
      <input
        ref={input}
        role="combobox"
        aria-label="Filter by tags"
        placeholder={selected.length ? 'Add another tag…' : 'Filter by tags…'}
        autoComplete="off"
        aria-autocomplete="list"
        aria-controls="tag-options"
        aria-expanded={open}
        aria-activedescendant={open && active ? 'tag-option-' + index : undefined}
        value={query}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value)
          setIndex(0)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Escape') {
            setOpen(false)
            setQuery('')
            setIndex(0)
          }
          if (e.key === 'Backspace' && !query && selected.length) apply(selected.slice(0, -1))
          if (e.key === 'Enter' && open && active) {
            e.preventDefault()
            apply([...selected, active])
          }
          if (['ArrowDown', 'ArrowUp'].includes(e.key) && options.length) {
            e.preventDefault()
            setOpen(true)
            setIndex(
              open
                ? (index + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length
                : 0,
            )
          }
        }}
      />
      {open && (
        <div className="tag-options" id="tag-options" role="listbox" aria-label="Available tags">
          {options.map((t, i) => (
            <div
              role="option"
              aria-selected={i === index}
              key={t}
              id={'tag-option-' + i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => apply([...selected, t])}
            >
              <code data-tag={tagGroup(t)}>{t}</code>
            </div>
          ))}
          {!options.length && <small>No matching tags</small>}
        </div>
      )}
    </div>
  )
}
