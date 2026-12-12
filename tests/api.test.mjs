import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
import { journalAPI } from '../src/db.ts'

// Exercise the same SQL through a small in-memory equivalent of D1's statement interface.
function dbFor(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'))
  return {
    prepare(sql) {
      const stmt = db.prepare(sql)
      return {
        bind(...args) {
          return { all: async () => ({results:stmt.all(...args)}), first: async () => stmt.get(...args) }
        }
      }
    }
  }
}

const url = 'https://example.test/api/journal'
const get = () => new Request(url)
const put = (data, version=0, headers={}) => new Request(url,{
  method:'PUT',
  headers:{'Content-Type':'application/json','X-Planbing':'1',...headers},
  body:JSON.stringify({id:'2026-01-05', data, version})
})

test('the journal requires identity and isolates accounts with the same record date', async t => {
  const db = dbFor(t)
  assert.equal((await journalAPI(get(), db, undefined)).status,401)
  assert.equal((await journalAPI(get(), undefined, 'a')).status,503)
  assert.equal((await journalAPI(put({note:'first'}),db,'a')).status,200)
  assert.deepEqual(await (await journalAPI(get(),db,'b')).json(),[])
  assert.equal((await journalAPI(put({note:'second'}),db,'b')).status,200)
  const res = await journalAPI(get(),db,'a')
  assert.match(res.headers.get('cache-control'),/no-store/)
  assert.deepEqual(await res.json(),[{id:'2026-01-05',version:1,data:{note:'first'}}])
})

test('stale edits fail while retries of a successful write are idempotent', async t => {
  const db = dbFor(t)
  const save = (note,ver) => journalAPI(put({note},ver),db,'a')
  assert.equal((await (await save('first',0)).json()).version,1)
  assert.equal((await (await save('first',0)).json()).version,1)
  assert.equal((await (await save('second',1)).json()).version,2)
  assert.equal((await save('stale',1)).status,409)
  assert.equal((await (await journalAPI(get(),db,'a')).json())[0].data.note,'second')
})

test('invalid, oversized, and cross-site writes are rejected', async t => {
  const db = dbFor(t)
  for (const [req,status] of [
    [put({minutes:-1}),400],
    [put({note:'x'.repeat(33000)}),413],
    [put({},0,{'sec-fetch-site':'cross-site'}),403],
    [put({},0,{'x-planbing':'0'}),403]
  ]) assert.equal((await journalAPI(req,db,'a')).status,status)
  assert.deepEqual(await (await journalAPI(get(),db,'a')).json(),[])
})
