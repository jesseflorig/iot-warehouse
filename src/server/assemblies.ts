import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { availableMember, type Assembly } from '../shared/assemblies.ts'
import { categories, type Product } from '../shared/model.ts'
import { requireValue as check } from './files.ts'

export function assemblyLibrary(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS assemblies(
    id TEXT, revision INTEGER, body TEXT NOT NULL, PRIMARY KEY(id, revision))`)
  const insert = db.prepare('INSERT INTO assemblies VALUES (?, ?, ?)')
  function append(a: Assembly) {
    insert.run(a.id, a.revision, JSON.stringify(a))
  }
  function list(): Assembly[] {
    return db
      .prepare('SELECT body FROM assemblies ORDER BY rowid DESC')
      .all()
      .map((row) => JSON.parse(String(row.body)))
  }
  function save(input: Assembly, products: Product[]) {
    const history = list()
    const current = history.find((a) => a.id === input.id)
    check(
      (input.id === '' && input.revision === 0) || (current && current.revision === input.revision),
      'Assembly changed. Reload before revising.',
    )
    check(typeof input.name === 'string' && input.name.trim(), 'Name the assembly.')
    const name = input.name.trim()
    check(
      !history.some((a) => a.id !== input.id && a.name.toLowerCase() === name.toLowerCase()),
      'An assembly already uses this name.',
    )
    check(Array.isArray(input.members) && input.members.length, 'Add a component first.')
    const members = input.members.map((member) => {
      check(member && availableMember(member, products), 'Component or revision unavailable.')
      const { id, version, role, externalSupply } = member
      check(typeof role === 'string')
      check(externalSupply === undefined || typeof externalSupply === 'boolean')
      if (externalSupply) {
        const p = products.find((p) => p.id === id)!
        check(p.category.split(' / ')[0] !== categories[0], 'External supply is for modules only.')
      }
      return { id, version, role: role.trim(), ...(externalSupply ? { externalSupply } : {}) }
    })
    const next = { id: current?.id ?? randomUUID(), revision: input.revision + 1, name, members }
    append(next)
  }
  return { list, save, seed: append }
}
