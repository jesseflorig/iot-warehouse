import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { warehouse } from '../src/server/store.ts'
import { attachment, blank } from '../src/shared/model.ts'

test('upgrade preserves named versions, attachment scopes and independent document history', () => {
  const root = mkdtempSync(join(tmpdir(), 'warehouse-upgrade-'))
  const db = new DatabaseSync(join(root, 'warehouse.sqlite'))
  db.exec(`CREATE TABLE products(id TEXT PRIMARY KEY, body TEXT NOT NULL);
    CREATE TABLE versions(doc TEXT,hash TEXT,ext TEXT,url TEXT,created INTEGER,PRIMARY KEY(doc,hash));
    INSERT INTO versions VALUES ('doc','hash','pdf','',100);
    PRAGMA user_version=1`)
  const { versions, ...base } = blank()
  const files = [attachment('Unknown'), attachment(''), attachment('B')]
  const insert = db.prepare('INSERT INTO products VALUES (?,?)')
  for (const [id, revisions] of Object.entries({
    default: ['Unknown', 'B'],
    collision: ['Unknown', '1', 'B'],
    named: ['A', 'B'],
  })) {
    insert.run(
      id,
      JSON.stringify({ ...base, id, revisions, attachments: id === 'named' ? [] : files }),
    )
  }
  db.close()
  for (let i = 0; i < 2; i++) {
    const store = warehouse(root)
    const catalog = store.catalog()
    const [first, collision, named] = ['default', 'collision', 'named'].map(
      (id) => catalog.products.find((p) => p.id === id)!,
    )
    assert.deepEqual(first.versions, ['1', 'B'])
    assert.deepEqual(
      first.attachments.map((a) => a.scope),
      ['1', '', 'B'],
    )
    assert.deepEqual(collision.versions, ['Unknown', '1', 'B'])
    assert.deepEqual(collision.attachments, files)
    assert.deepEqual(named.versions, ['A', 'B'])
    assert.equal(catalog.versions[0].hash, 'hash')
    store.close()
  }
})
