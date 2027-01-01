import { localDefaults, lightingProfile } from '../../shared/lighting.ts'
import { useEffect, useState } from 'react'
import { newBuild, templates, type Build, type Part, type Template } from '../../shared/builds.ts'
import { availableMember, type Assembly } from '../../shared/assemblies.ts'
import { connections, plan } from '../../shared/connections.ts'
import type { Product } from '../../shared/model.ts'
import { buildOptions } from './build-options.tsx'

function initialBuild(id: string, builds: Build[], products: Product[]) {
  if (id === 'new') return newBuild()
  const preset = (Object.keys(templates) as Template[]).find((key) => key.toLowerCase() === id)
  if (preset) return newBuild(preset)
  const saved = builds.find((b) => b.id === id)
  return (
    saved && {
      ...saved,
      parts: saved.parts.map((p) =>
        p.link ||
        p.uid ||
        !products.some((item) => item.id === p.id && lightingProfile(item, p.version).dimmer)
          ? p
          : { ...p, uid: crypto.randomUUID() },
      ),
    }
  )
}

function session(id: string, builds: Build[], products: Product[]) {
  const draft = initialBuild(id, builds, products)
  return {
    id, draft, status: '', error: '',
    queue: { tail: Promise.resolve(), saved: draft },
  }
}

// Catalog and editor actions share a queue. Each write needs the previous server stamp.
export function useDraft(
  id: string, builds: Build[], products: Product[],
  save: (build: Build) => Promise<Build>,
  onSaved: (saved: Build, previousId: string) => void,
) {
  const [state, setState] = useState(() => session(id, builds, products))
  if (state.id !== id) setState(session(id, builds, products))
  const { draft, queue, error, status } = state
  const dirty = status === 'Saving…' || !!error
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function edit(next: Build) {
    const change = { ...next, name: next.name.trim() || 'Untitled build' }
    setState({ ...state, draft: change, status: 'Saving…', error: '' })
    queue.tail = queue.tail.then(async () => {
      const previous = queue.saved!
      try {
        const saved = await save({ ...change, id: previous.id, stamp: previous.stamp })
        queue.saved = saved
        setState((current) => {
          if (current.queue !== queue) return current
          const latest = current.draft === change
          return {
            ...current, id: saved.id,
            draft: latest ? saved : current.draft,
            status: latest ? 'Saved' : current.status,
          }
        })
        onSaved(saved, previous.id || id)
      } catch (e) {
        setState((current) => current.draft === change
          ? { ...current, status: '', error: 'Not saved. ' + (e as Error).message }
          : current)
      }
    })
  }

  function sync(next: Build) {
    queue.saved = next
    setState((current) => current.queue === queue ? { ...current, draft: next } : current)
  }
  const available =
    draft &&
    draft.parts.every((part) => {
      const product = products.find((p) => p.id === part.id)
      return product?.versions.includes(part.version) && (draft.id || !product.archived)
    })

  function replace(parts: Part[]) {
    if (!draft) return false
    const pins = plan(parts, products).digital
    const clear = parts.some((part) => part.pin && !pins.includes(part.pin))
    if (clear && !confirm('This change clears unavailable GPIO assignments. Continue?'))
      return false
    edit({
      ...draft,
      parts: parts.map((p) => (p.pin && !pins.includes(p.pin) ? { ...p, pin: '' } : p)),
    })
    return true
  }

  function append(parts: Part[], product: Product, version: string): Part {
    const layout = plan(parts, products)
    const profile = connections(product, version)
    const address =
      buildOptions(profile).addressable && profile.addresses.length > 1
        ? (profile.addresses.find((a) => !layout.addresses.has(a)) ?? profile.addresses[0])
        : undefined
    const pin = profile.data?.key === 'Digital bus' ? (layout.free[0] ?? '') : ''
    return { id: product.id, version, pin, address }
  }

  function add(product: Product, version: string) {
    if (!draft || !available || product.archived) return
    const part = append(draft.parts, product, version)
    if (lightingProfile(product, version).dimmer) part.uid = crypto.randomUUID()
    replace([...draft.parts, part])
  }

  function addAssembly(assembly: Assembly, name: string) {
    if (!draft || !available || !assembly.members.every((m) => availableMember(m, products)))
      return false
    const instance = crypto.randomUUID()
    const parts = [...draft.parts]
    for (const m of assembly.members) {
      const product = products.find((p) => p.id === m.id)!
      parts.push({
        ...append(parts, product, m.version),
        externalSupply: m.externalSupply,
        role: m.role,
        defaults: localDefaults(instance, m.lighting),
        link: {
          id: assembly.id,
          revision: assembly.revision,
          instance,
          name: name.trim(),
          member: m.key!,
        },
      })
    }
    return replace(parts)
  }

  return { draft: available ? draft : undefined, edit, replace, add, addAssembly, sync, status, error, queue }
}
