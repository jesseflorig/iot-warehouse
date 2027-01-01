import { localDefaults, type Lighting } from './lighting.ts'
import type { Part } from './builds.ts'
import type { Product } from './model.ts'

export type Member = {
  key?: string
  lighting?: Lighting
  id: string
  version: string
  role: string
  externalSupply?: boolean
}

export type Assembly = {
  id: string
  revision: number
  stamp: number
  name: string
  members: Member[]
}

export function availableMember(member: Member, products: Product[]) {
  return products.some(
    (p) => p.id === member.id && !p.archived && p.versions.includes(member.version),
  )
}

export type AssemblyLink = {
  id: string
  revision: number
  instance: string
  name: string
  member: string
}

export function linkedTo(link: AssemblyLink | undefined, assembly: Assembly) {
  return link?.id === assembly.id && link.revision === assembly.revision
}

export function instanceNames(parts: Part[], assembly?: Assembly) {
  const names = new Map<string, string>()
  for (const { link } of parts) {
    if (link && (!assembly || linkedTo(link, assembly))) names.set(link.instance, link.name)
  }
  return [...names.values()]
}

// Stable member keys distinguish identical parts such as the three PWM dimmers.
export function syncAssembly(parts: Part[], assembly: Assembly): Part[] {
  const groups = new Map<string, Map<string, Part>>()
  for (const part of parts) {
    const link = part.link
    if (!link || !linkedTo(link, assembly)) continue
    if (!groups.has(link.instance)) groups.set(link.instance, new Map())
    groups.get(link.instance)!.set(link.member, part)
  }
  if (!groups.size) return parts
  return parts.flatMap((part) => {
    const link = part.link
    if (!link || !linkedTo(link, assembly)) return [part]
    const group = groups.get(link.instance)
    if (!group) return []
    groups.delete(link.instance)
    return assembly.members.map((m) => {
      const prev = group.get(m.key!)
      return {
        ...(prev?.id === m.id ? prev : { pin: '' }),
        id: m.id,
        version: m.version,
        role: m.role,
        defaults: localDefaults(link.instance, m.lighting),
        externalSupply: m.externalSupply,
        link: { ...link, member: m.key! },
      }
    })
  })
}
