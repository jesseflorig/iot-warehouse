import { useState } from 'react'
import { newBuild, templates, type Build, type Part, type Template } from '../../shared/builds.ts'
import { connections, plan } from '../../shared/connections.ts'
import type { Product } from '../../shared/model.ts'
import { buildOptions } from './build-options.tsx'

function initialBuild(id: string, builds: Build[]) {
  if (id === 'new') return newBuild()
  const preset = (Object.keys(templates) as Template[]).find((key) => key.toLowerCase() === id)
  return preset ? newBuild(preset) : builds.find((b) => b.id === id)
}

// The editor, catalog and component tabs share one draft until the active build changes.
export function useDraft(id: string, builds: Build[], products: Product[]) {
  const [state, setState] = useState(() => ({ id, draft: initialBuild(id, builds) }))
  if (state.id !== id) setState({ id, draft: initialBuild(id, builds) })
  const { draft } = state
  const edit = (next: Build) => setState({ id, draft: next })
  const available = draft && draft.parts.every((part) => {
    const product = products.find((p) => p.id === part.id)
    return product?.versions.includes(part.version) && (draft.id || !product.archived)
  })

  function replace(parts: Part[]) {
    if (!draft) return false
    const pins = plan(parts, products).digital
    const clear = parts.some((part) => part.pin && !pins.includes(part.pin))
    if (clear && !confirm('This change clears unavailable GPIO assignments. Continue?')) return false
    edit({
      ...draft,
      parts: parts.map((p) => (p.pin && !pins.includes(p.pin) ? { ...p, pin: '' } : p)),
    })
    return true
  }

  function add(product: Product, version: string) {
    if (!draft || !available || product.archived) return
    const layout = plan(draft.parts, products)
    const profile = connections(product, version)
    const address =
      buildOptions(profile).addressable && profile.addresses.length > 1
        ? (profile.addresses.find((a) => !layout.addresses.has(a)) ?? profile.addresses[0])
        : undefined
    const pin = profile.data?.key === 'Digital bus' ? (layout.free[0] ?? '') : ''
    replace([...draft.parts, { id: product.id, version, pin, address }])
  }

  return { draft: available ? draft : undefined, edit, replace, add }
}
