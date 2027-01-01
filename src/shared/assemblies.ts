import type { Product } from './model.ts'

export type Member = {
  id: string
  version: string
  role: string
  externalSupply?: boolean
}

export type Assembly = {
  id: string
  revision: number
  name: string
  members: Member[]
}

export function availableMember(member: Member, products: Product[]) {
  return products.some(
    (p) => p.id === member.id && !p.archived && p.versions.includes(member.version),
  )
}
