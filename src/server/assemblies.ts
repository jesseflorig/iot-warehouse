import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { availableMember, type Assembly, type Member } from '../shared/assemblies.ts'
import { categories, type Product } from '../shared/model.ts'
import { requireValue as check } from './files.ts'

export function assemblyLibrary(db: DatabaseSync) {
  // Preserve the original revision history while upgrading pre-link workspaces.
  const legacy = db
    .prepare('PRAGMA table_info(assemblies)')
    .all()
    .some((c) => c.name === 'revision')
  if (legacy) db.exec('ALTER TABLE assemblies RENAME TO assembly_history')
  db.exec('CREATE TABLE IF NOT EXISTS assemblies(id TEXT PRIMARY KEY, body TEXT NOT NULL)')
  const write = db.prepare('INSERT OR REPLACE INTO assemblies VALUES (?, ?)')
  function put(a: Assembly) {
    const members = a.members.map((m) => ({ ...m, key: m.key ?? randomUUID() }))
    const stored = { ...a, members }
    write.run(a.id + ':' + a.revision, JSON.stringify(stored))
    return stored
  }
  if (legacy) {
    const revisions = db.prepare('SELECT body FROM assembly_history ORDER BY revision').all()
    const history = new Map<string, Assembly>()
    for (const row of revisions) {
      const { id, revision, name, members } = JSON.parse(String(row.body))
      history.set(id + ':' + revision, put({ id, name, members, stamp: revision, revision }))
    }
    // Resolve each saved role against the exact revision originally used.
    const update = db.prepare('UPDATE builds SET body=? WHERE id=?')
    for (const row of db.prepare('SELECT body FROM builds').all()) {
      const build = JSON.parse(String(row.body))
      let changed = false
      // Only intact, ordered groups have enough information to restore a live link.
      for (const [i, part] of build.parts.entries()) {
        if (!part.source) continue
        const { assembly, revision, member } = part.source
        const group = history.get(assembly + ':' + revision)
        const original = group?.members[member]
        check(group && original && original.id === part.id, 'Cannot recover assembly role.')
        if (
          member === 0 &&
          group.members.every((m, j) => {
            const p = build.parts[i + j]
            return (
              p?.source?.assembly === assembly &&
              p.source.revision === revision &&
              p.source.member === j &&
              p.id === m.id &&
              p.version === m.version &&
              !!p.externalSupply === !!m.externalSupply
            )
          })
        ) {
          const instance = randomUUID()
          group.members.forEach((m, j) => {
            build.parts[i + j].link = {
              id: assembly,
              revision,
              instance,
              name: group.name,
              member: m.key,
            }
          })
        }
        if (original.role) part.role = original.role
        delete part.source
        changed = true
      }
      if (changed) update.run(JSON.stringify(build), build.id)
    }
  }
  // Quick-add builds have no source IDs. Preserve their standalone components.
  for (const row of db
    .prepare("SELECT body FROM assemblies WHERE json_extract(body, '$.revision') IS NULL")
    .all()) {
    const a = JSON.parse(String(row.body))
    const previous = db.prepare("SELECT 1 FROM sqlite_master WHERE name='assembly_history'").get()
      ? db.prepare('SELECT body FROM assembly_history WHERE id=? ORDER BY revision').all(a.id)
      : []
    for (const old of previous) {
      const snapshot = JSON.parse(String(old.body))
      put({ ...snapshot, stamp: snapshot.revision })
    }
    const last = JSON.parse(String(previous.at(-1)?.body ?? '{}'))
    // Quick-add saves also changed the stamp for edits to names and roles.
    const sameHardware = last.members?.length === a.members.length &&
      a.members.every((m: Member, i: number) => {
        const old = last.members[i]
        return old.id === m.id && old.version === m.version &&
          !!old.externalSupply === !!m.externalSupply
      })
    const revision = last.revision ? last.revision + Number(!sameHardware) : 1
    // Move the quick-add record to the composite key, retaining all its data.
    db.prepare('UPDATE OR REPLACE assemblies SET id=? WHERE id=?').run(a.id + ':' + revision, a.id)
    put({ ...a, revision })
  }
  function list(): Assembly[] {
    return db
      .prepare('SELECT body FROM assemblies ORDER BY rowid DESC')
      .all()
      .map((row) => JSON.parse(String(row.body)))
  }
  function save(input: Assembly, products: Product[], fork: boolean) {
    const groups = list()
    const current = groups.find((a) => a.id === input.id && a.revision === input.revision)
    check(
      (input.id === '' && input.stamp === 0 && !fork) || (current && current.stamp === input.stamp),
      'Assembly changed. Reload before editing.',
    )
    check(typeof input.name === 'string' && input.name.trim(), 'Name the assembly.')
    const name = input.name.trim()
    check(
      !groups.some((a) => a.id !== input.id && a.name.toLowerCase() === name.toLowerCase()),
      'An assembly already uses this name.',
    )
    check(Array.isArray(input.members) && input.members.length, 'Add a component first.')
    const keys = new Set<string>()
    const members = input.members.map((member) => {
      check(member && availableMember(member, products), 'Component or revision unavailable.')
      const { id, version, role, externalSupply } = member
      check(typeof role === 'string')
      check(externalSupply === undefined || typeof externalSupply === 'boolean')
      if (externalSupply) {
        const p = products.find((p) => p.id === id)!
        check(p.category.split(' / ')[0] !== categories[0], 'External supply is for modules only.')
      }
      const key = member.key ?? randomUUID()
      check(
        !keys.has(key) &&
          (!member.key || current?.members.some((m) => m.key === key && m.id === id)),
        'Invalid assembly member.',
      )
      keys.add(key)
      return { key, id, version, role: role.trim(), ...(externalSupply ? { externalSupply } : {}) }
    })
    const revision = fork
      ? Math.max(...groups.filter((a) => a.id === input.id).map((a) => a.revision)) + 1
      : (current?.revision ?? 1)
    return put({
      id: current?.id ?? randomUUID(),
      revision,
      stamp: Math.max(Date.now(), input.stamp + 1),
      name,
      members,
    })
  }
  return { list, save, seed: put }
}
