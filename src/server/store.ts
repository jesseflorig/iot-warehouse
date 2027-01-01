import { readLighting } from './lighting.ts'
import { localDefaults, type Lighting } from '../shared/lighting.ts'
import { lighting } from '../data/assemblies.ts'
import { assemblyLibrary } from './assemblies.ts'
import { syncAssembly, type Assembly, type AssemblyLink } from '../shared/assemblies.ts'
import { plan } from '../shared/connections.ts'
import { newBuild, templates, type Template, type Build } from '../shared/builds.ts'
import { validateSheets } from './validate-technical.ts'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { populate } from '../data/profiles.ts'
import { seed } from '../data/seed.ts'
import { download, extension, link, requireValue as check } from './files.ts'
import { blank, attachment } from '../shared/model.ts'
import type { Product, Version, Catalog, Attachment } from '../shared/model.ts'

function str(s: unknown) {
  check(typeof s === 'string' && s.length <= 10000)
  return s.trim()
}
function required(s: unknown) {
  const v = str(s)
  check(v, 'Complete the required fields')
  return v
}
export function warehouse(root: string, fetchFile = download) {
  for (const dir of ['documents', 'images', 'exports'])
    mkdirSync(join(root, dir), { recursive: true })
  const db = new DatabaseSync(join(root, 'warehouse.sqlite'))
  function transaction<T>(fn: () => T): T {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  transaction(() => {
    const version = db.prepare('PRAGMA user_version').get()!.user_version
    if (version === 3 || version === 2) return
    if (version === 1) {
      const update = db.prepare('UPDATE products SET body=? WHERE id=?')
      for (const row of db.prepare('SELECT id, body FROM products').all()) {
        const { revisions, ...product } = JSON.parse(String(row.body)) as Omit<
          Product,
          'versions'
        > & {
          revisions: string[]
        }
        // Never merge the old placeholder with a user-defined version named "1".
        const replaceDefault = revisions[0] === 'Unknown' && !revisions.includes('1')
        const versions = revisions.map((v) => (replaceDefault && v === 'Unknown' ? '1' : v))
        if (replaceDefault) {
          for (const file of product.attachments) {
            if (file.scope === 'Unknown') file.scope = '1'
          }
        }
        update.run(JSON.stringify({ ...product, versions }), row.id)
      }
      db.exec('PRAGMA user_version=2')
      return
    }
    check(version === 0, 'Unsupported workspace version')
    db.exec(`CREATE TABLE products(id TEXT PRIMARY KEY, body TEXT NOT NULL);
      CREATE TABLE versions(doc TEXT,hash TEXT,ext TEXT,url TEXT,created INTEGER,PRIMARY KEY(doc,hash));
      PRAGMA user_version=2`)
    for (const item of seed())
      db.prepare('INSERT INTO products VALUES (?,?)').run(item.id, JSON.stringify(item))
  })
  transaction(() => {
    const version = db.prepare('PRAGMA user_version').get()!.user_version
    // Profile data only: keep the v3 schema readable by earlier releases.
    const products: Product[] =
      version === 3
        ? db
            .prepare("SELECT body FROM products WHERE id IN ('feather', 'poe', 'shim')")
            .all()
            .map((row) => JSON.parse(String(row.body)))
        : catalog().products
    const defaults = seed()
    for (const p of products) {
      const base = defaults.find((x) => x.id === p.id)
      if (p.id === 'poe' && base && p.name === 'PoE Ethernet Expansion Board') {
        p.name = base.name
        p.stamp++
        db.prepare('UPDATE products SET body=? WHERE id=?').run(JSON.stringify(p), p.id)
      }
      if (!base?.technical || !p.versions.includes('1') || base.name !== p.name) continue
      const current = p.technical?.find((s) => s.version === '1')
      if (version === 3 || p.technical) {
        // Only replace an untouched starter sheet. Never restore cleared rows or reviews.
        if (p.attachments.some((a) => a.pin && base.attachments.some((ref) => ref.url === a.url)))
          continue
        if (
          !current ||
          !['feather', 'poe', 'shim'].includes(p.id) ||
          p.model !== base.model ||
          p.maker !== base.maker
        )
          continue
        const legacy = populate({ ...base, technical: undefined }, true).technical![0]
        for (const row of legacy.specs) {
          const url = base.attachments.find((a) => a.id === row.source)?.url
          row.source = p.attachments.find(
            (a) => a.url === url && !a.pin && (!a.scope || a.scope === '1'),
          )?.id
        }
        if (legacy.specs.some((r) => !r.source) || !isDeepStrictEqual(current, legacy)) continue
      }
      const ids = new Map<string, string>()
      for (const ref of base.attachments) {
        const existing = p.attachments.find(
          (a) => a.url === ref.url && (!a.scope || a.scope === '1'),
        )
        if (existing) ids.set(ref.id, existing.id)
        else if (
          [
            'Arduino-Pico pin definitions',
            'Silicognition product details',
            'Silicognition Arduino Ethernet example',
          ].includes(ref.title)
        ) {
          p.attachments.push(ref)
          ids.set(ref.id, ref.id)
        }
      }
      const updated = base.technical.map((s) => ({
        ...s,
        specs: s.specs
          .filter(
            (r) => ids.has(r.source!) && (!r.target || products.some((x) => x.id === r.target)),
          )
          .map((r) => ({ ...r, source: ids.get(r.source!) })),
      }))
      p.technical = p.technical?.map((s) => (s === current ? updated[0] : s)) ?? updated
      validateSheets(p.technical, p, products)
      p.stamp++
      db.prepare('UPDATE products SET body=? WHERE id=?').run(JSON.stringify(p), p.id)
    }
    if (version !== 3) db.exec('PRAGMA user_version=3')
  })
  db.exec('CREATE TABLE IF NOT EXISTS builds(id TEXT PRIMARY KEY, body TEXT NOT NULL)')
  const library = transaction(() => assemblyLibrary(db))
  transaction(() => {
    if (library.list().length) return
    const products = catalog().products
    const defaults = seed()
    if (lighting.members.every((m) => {
      const p = products.find((p) => p.id === m.id)
      const original = defaults.find((p) => p.id === m.id)!
      return p && !p.archived && p.versions.includes(m.version) &&
        p.name === original.name && p.model === original.model && p.category === original.category
    })) library.seed(lighting)
  })
  function saveAssembly(input: Assembly, fork = false) {
    return transaction(() => {
      const products = catalog().products
      const saved = library.save(input, products, fork)
      const updates = []
      for (const b of builds()) {
        const parts = syncAssembly(b.parts, saved)
        if (parts === b.parts) continue
        const conflicts = plan(parts, products).checks.filter((c) => c.result === 'Conflict')
        if (conflicts.length) {
          const existing = plan(b.parts, products).checks.filter((c) => c.result === 'Conflict')
          for (const issue of conflicts) {
            const match = existing.findIndex((c) => c.message === issue.message && c.part === issue.part)
            check(match >= 0, 'Cannot update ' + b.name + '. ' + issue.message)
            existing.splice(match, 1)
          }
        }
        const stamp = Math.max(Date.now(), b.stamp + 1)
        updates.push({ id: b.id, before: b.stamp, stamp })
        db.prepare('UPDATE builds SET body=? WHERE id=?').run(JSON.stringify({ ...b, parts, stamp }), b.id)
      }
      return { saved, updates }
    })
  }
  function builds(): Build[] {
    return db
      .prepare('SELECT body FROM builds ORDER BY rowid DESC')
      .all()
      .map((row) => JSON.parse(String(row.body)))
  }
  function createBuild(template?: Template) {
    return transaction(() => {
      check(template === undefined || (typeof template === 'string' && Object.hasOwn(templates, template)),
        'Unknown build template.')
      const prefix = template ? 'New ' + template + ' Build ' : 'New Build '
      const names = new Set(builds().map((b) => b.name.toLowerCase()))
      let number = 1
      while (names.has(prefix.toLowerCase() + number)) number++
      return writeBuild({ ...newBuild(template), name: prefix + number })
    })
  }
  function saveBuild(input: Build) {
    return transaction(() => writeBuild(input))
  }
  function writeBuild(input: Build) {
    const old = builds().find((b) => b.id === input.id)
    check(
      input.id === '' || (old && old.stamp === input.stamp),
      'Build changed. Reload before editing.',
    )
    check(Array.isArray(input.parts), 'Invalid component list.')
    const products = catalog().products
    const revisions = library.list()
    const instances = new Map<string, { link: AssemblyLink; assembly: Assembly; count: number }>()
    const retained = [...(old?.parts ?? [])]
    const parts = input.parts.map(
      ({ id, version, pin, address, optionalPins, externalSupply, role, link, lighting, uid }) => {
        const p = products.find((p) => p.id === id)
        check(p && p.versions.includes(version), 'Component or revision unavailable.')
        if (p.archived) {
          const match = retained.findIndex((part) => part.id === id && part.version === version)
          check(match >= 0, 'Restore archived components before adding them.')
          retained.splice(match, 1)
        }
        let defaults: Lighting | undefined
        const settings = readLighting(lighting, p, version)
        check(uid === undefined || (typeof uid === 'string' && /^[a-zA-Z0-9_-]{1,90}$/.test(uid)))
        let validated: AssemblyLink | undefined
        if (link !== undefined) {
          check(link && typeof link === 'object')
          const instance = required(link.instance)
          const name = required(link.name)
          const assembly = revisions.find((a) => a.id === link.id && a.revision === link.revision)
          check(assembly, 'Unknown assembly revision.')
          validated = { id: assembly.id, revision: assembly.revision, instance, name, member: required(link.member) }
          const group = instances.get(instance) ?? { link: validated, assembly, count: 0 }
          const m = assembly.members[group.count++]
          check(group.assembly === assembly && group.link.name === name &&
            m && m.key === link.member && m.id === id && m.version === version &&
            m.role === (role ?? '') && !!m.externalSupply === !!externalSupply,
            'Assembly changed. Reload before saving.')
          defaults = localDefaults(instance, m.lighting)
          instances.set(instance, group)
        }
        check(externalSupply === undefined || typeof externalSupply === 'boolean')
        check(optionalPins === undefined || Array.isArray(optionalPins), 'Invalid optional pins')
        return {
          id,
          version,
          pin: str(pin),
          ...(validated ? { link: validated } : {}),
          ...(uid && !validated ? { uid } : {}),
          ...(defaults ? { defaults } : {}),
          ...(settings ? { lighting: settings } : {}),
          ...(role === undefined || role === '' ? {} : { role: str(role) }),
          ...(externalSupply ? { externalSupply } : {}),
          ...(address === undefined ? {} : { address: required(address) }),
          ...(optionalPins === undefined
            ? {}
            : { optionalPins: [...new Set(optionalPins.map(required))] }),
        }
      },
    )
    for (const group of instances.values())
      check(group.count === group.assembly.members.length, 'Incomplete assembly. Reload before saving.')
    const build: Build = {
      id: old?.id ?? randomUUID(),
      stamp: Math.max(Date.now(), (old?.stamp ?? 0) + 1),
      name: required(input.name),
      parts,
    }
    db.prepare('INSERT OR REPLACE INTO builds VALUES (?,?)').run(build.id, JSON.stringify(build))
    return build
  }
  function deleteBuild(id: string, stamp: number) {
    transaction(() => {
      check(
        builds().some((b) => b.id === id && b.stamp === stamp),
        'Build changed. Reload before deleting.',
      )
      db.prepare('DELETE FROM builds WHERE id=?').run(id)
    })
  }
  function catalog(): Catalog {
    const products: Product[] = db
      .prepare('SELECT body FROM products')
      .all()
      .map((r) => JSON.parse(String(r.body)))
    const versions = db
      .prepare('SELECT * FROM versions ORDER BY rowid')
      .all() as unknown as Version[]
    return { products: products.sort((a, b) => b.stamp - a.stamp), versions }
  }
  function path(v: Version) {
    check(/^[a-f0-9]{64}$/.test(v.hash) && ['pdf', 'png', 'jpg', 'webp'].includes(v.ext))
    return join(root, v.ext === 'pdf' ? 'documents' : 'images', v.hash + '.' + v.ext)
  }
  function current(id: string, stamp: number) {
    const p = catalog().products.find((x) => x.id === id)
    check(p && p.stamp === stamp, 'Record changed. Reload before editing.')
    return p
  }
  async function save(input: Product) {
    const old = input.id ? current(input.id, input.stamp) : blank()
    check(
      Array.isArray(input.versions) && input.versions.length && Array.isArray(input.attachments),
    )
    const p: Product = {
      ...blank(),
      id: old.id || randomUUID(),
      name: required(input.name),
      category: required(input.category),
      maker: str(input.maker),
      tags: str(input.tags),
      model: str(input.model),
      description: str(input.description),
      versions: [...new Set(input.versions.map(required))],
      archived: old.archived,
      stamp: Math.max(Date.now(), old.stamp + 1),
    }
    check(
      old.versions.every((r) => p.versions.includes(r)) || !old.id,
      'Cannot remove existing versions',
    )
    const { versions, products } = catalog()
    const pending: { v: Version; data: Buffer }[] = []
    for (const item of input.attachments) {
      const prior = old.attachments.find((f) => f.id === item.id)
      const a: Attachment = {
        ...attachment(str(item.scope), str(item.url), required(item.title)),
        id: required(item.id),
        caption: str(item.caption),
        kind: required(item.kind),
        cover: item.cover === true,
        doc: prior?.doc || '',
        pin: str(item.pin),
      }
      check(!p.attachments.some((f) => f.id === a.id))
      check(!a.scope || p.versions.includes(a.scope))
      if (a.url) link(a.url)
      if (item.linkTo && !prior) a.doc = required(item.linkTo)
      if (item.data || item.download) {
        const data = item.download ? await fetchFile(a.url) : Buffer.from(item.data!, 'base64')
        const ext = extension(data)
        a.pin = createHash('sha256').update(data).digest('hex')
        a.doc ||= versions.find((v) => v.hash === a.pin)?.doc || randomUUID()
        const v = { doc: a.doc, hash: a.pin, ext, url: a.url, created: Date.now() }
        pending.push({ v, data })
        versions.push(v)
      }
      check(
        a.doc ? versions.some((v) => v.doc === a.doc && v.hash === a.pin) : a.url && !a.pin,
        'Choose a file or URL',
      )
      p.attachments.push(a)
    }
    p.technical = validateSheets(input.technical ?? old.technical ?? [], p, products, old)
    transaction(() => {
      if (old.id) current(old.id, old.stamp)
      for (const { v, data } of pending) {
        if (!existsSync(path(v))) writeFileSync(path(v), data, { flag: 'wx', mode: 0o600 })
        db.prepare('INSERT OR IGNORE INTO versions VALUES (?,?,?,?,?)').run(
          v.doc,
          v.hash,
          v.ext,
          v.url,
          v.created,
        )
      }
      db.prepare('INSERT OR REPLACE INTO products VALUES (?,?)').run(p.id, JSON.stringify(p))
    })
    return p
  }
  function remove(id: string, stamp: number, action: string) {
    transaction(() => {
      const p = current(id, stamp)
      if (action === 'delete') {
        check(p.archived, 'Archive before deleting')
        check(
          !library.list().some((a) => a.members.some((m) => m.id === id)),
          'Remove this component from assemblies before deleting it.',
        )
        check(
          !builds().some((b) => b.parts.some((part) => part.id === id)),
          'Remove this component from saved builds before deleting it.',
        )
        check(
          !catalog().products.some((x) =>
            x.technical?.some((s) => s.specs.some((r) => r.target === id)),
          ),
          'Unlink this component from technical dependencies before deleting',
        )
        db.prepare('DELETE FROM products WHERE id=?').run(id)
      } else {
        check(action === 'archive' || action === 'restore')
        p.archived = action === 'archive'
        p.stamp = Math.max(Date.now(), stamp + 1)
        db.prepare('UPDATE products SET body=? WHERE id=?').run(JSON.stringify(p), id)
      }
    })
  }
  function file(hash: string) {
    const v = catalog().versions.find((x) => x.hash === hash)
    check(v, 'Missing attachment')
    return { path: path(v), ext: v.ext }
  }
  return {
    catalog, builds, createBuild, saveBuild, deleteBuild, assemblies: library.list, saveAssembly,
    save, remove, file, close: () => db.close(),
  }
}
