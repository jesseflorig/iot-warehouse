import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { availableMember, type Assembly } from '../shared/assemblies.ts'
import { categories, type Product } from '../shared/model.ts'
import { requireValue as check } from './files.ts'

export function assemblyLibrary(db: DatabaseSync) {
  // Preserve the original revision history as a backup. Only current groups are editable.
  const legacy = db.prepare('PRAGMA table_info(assemblies)').all().some((c) => c.name === 'revision')
  if (legacy) db.exec('ALTER TABLE assemblies RENAME TO assembly_history')
  db.exec('CREATE TABLE IF NOT EXISTS assemblies(id TEXT PRIMARY KEY, body TEXT NOT NULL)')
  const write = db.prepare('INSERT OR REPLACE INTO assemblies VALUES (?, ?)')
  function put(a: Assembly) {
    write.run(a.id, JSON.stringify(a))
  }
  if (legacy) {
    const revisions = db.prepare('SELECT body FROM assembly_history ORDER BY revision').all()
    const history = new Map<string, Assembly['members']>()
    for (const row of revisions) {
      const { id, revision, name, members } = JSON.parse(String(row.body))
      history.set(id + ':' + revision, members)
      put({ id, name, members, stamp: revision })
    }
    // Resolve each saved role against the exact revision originally used.
    const update = db.prepare('UPDATE builds SET body=? WHERE id=?')
    for (const row of db.prepare('SELECT body FROM builds').all()) {
      const build = JSON.parse(String(row.body))
      let changed = false
      for (const part of build.parts) {
        if (!part.source) continue
        const { assembly, revision, member } = part.source
        const original = history.get(assembly + ':' + revision)?.[member]
        check(original && original.id === part.id, 'Cannot recover assembly role.')
        if (original.role) part.role = original.role
        delete part.source
        changed = true
      }
      if (changed) update.run(JSON.stringify(build), build.id)
    }
  }
  function list(): Assembly[] {
    return db
      .prepare('SELECT body FROM assemblies ORDER BY rowid DESC')
      .all()
      .map((row) => JSON.parse(String(row.body)))
  }
  function save(input: Assembly, products: Product[]) {
    const groups = list()
    const current = groups.find((a) => a.id === input.id)
    check(
      (input.id === '' && input.stamp === 0) || (current && current.stamp === input.stamp),
      'Assembly changed. Reload before editing.',
    )
    check(typeof input.name === 'string' && input.name.trim(), 'Name the assembly.')
    const name = input.name.trim()
    check(
      !groups.some((a) => a.id !== input.id && a.name.toLowerCase() === name.toLowerCase()),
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
    put({ id: current?.id ?? randomUUID(), stamp: Math.max(Date.now(), input.stamp + 1), name, members })
  }
  return { list, save, seed: put }
}
