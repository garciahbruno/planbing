import assert from 'node:assert/strict'
import test from 'node:test'
import { sample } from '../src/sample.ts'
import { complete, count, doneCount, expand, ids, isValid, monday, move, streak, summarize, toggle } from '../src/model.ts'
import { deviceStorage } from '../src/storage.ts'

const plan = sample('2026-01-05')
const slots = expand(plan, {}).flatMap(week => week.days)
const first = slots[0]

class MemoryStorage {
  rows = new Map()
  get length() { return this.rows.size }
  key(i) { return Array.from(this.rows.keys())[i] ?? null }
  getItem(k) { return this.rows.get(k) ?? null }
  setItem(k, v) { this.rows.set(k, v) }
}

test('a session survives a reload with its notes and exercise states intact', async () => {
  const disk = new MemoryStorage()
  const session = deviceStorage(disk)
  const data = toggle(first, {note:'Easy movement', minutes:21, effort:4}, '0.0')
  await session.save(first.date, data)
  const records = await deviceStorage(disk).read()
  assert.deepEqual(records[first.date], data)
  assert.equal(doneCount(first, data), 1)
  assert.equal(complete(first, data), false)
  assert.equal(doneCount(first, toggle(first, data, '0.0')), 0)
})

test('a stale tab cannot silently replace newer progress', async () => {
  const disk = new MemoryStorage()
  const a = deviceStorage(disk)
  const b = deviceStorage(disk)
  await a.read()
  await b.read()
  await a.save(first.date, {note:'one'})
  await assert.rejects(b.save(first.date, {note:'two'}), /another tab/)
  await b.save(slots[1].date, {note:'separate'})
  assert.equal((await a.read())[first.date].note, 'one')
})

test('bad or unrelated stored data is not silently overwritten', async () => {
  const disk = new MemoryStorage()
  disk.setItem('other-app', 'unrelated text')
  assert.deepEqual(await deviceStorage(disk).read(), {})
  await assert.rejects(deviceStorage(disk).save('2026-02-30', {note:'invalid'}))
  disk.setItem('planbing.v1:schedule', '{"goal":0}')
  await assert.rejects(deviceStorage(disk).read(), /invalid/)
  assert.equal(disk.getItem('planbing.v1:schedule'), '{"goal":0}')
})

test('only completed sessions contribute to the streak, and a partial week has time left', () => {
  const entries = {}
  for (const s of [slots[0], slots[1], slots[3], slots[4]]) {
    entries[s.date] = {checked:ids(s), minutes:10, note:'Done'}
  }
  assert.deepEqual(streak(slots, entries, slots[3].date, 2), {n:1,thisWeek:1})
  assert.deepEqual(streak(slots, entries, slots[4].date, 2), {n:2,thisWeek:2})
  assert.deepEqual(streak(slots, entries, slots[9].date, 2), {n:0,thisWeek:0})
  const summary = summarize(slots, entries)
  assert.equal(summary.total, 4)
  assert.equal(summary.minutes, 40)
  assert.equal(summary.notes.length, 4)
  const checked = ids(first)
  assert.equal(count(first), checked.length)
  assert.equal(complete(first,{checked,status:'Skipped'}),false)
  assert.equal(complete(first,{checked:checked.slice(1)}),false)
})

test('calendar days keep local dates across month, year and daylight saving boundaries', () => {
  assert.equal(move('2024-02-28',1), '2024-02-29')
  assert.equal(move('2026-03-08',1), '2026-03-09')
  assert.equal(move('2026-12-31',1), '2027-01-01')
  assert.equal(monday('2027-01-03'), '2026-12-28')
  assert.equal(expand(plan, {waits:[0,1]})[1].first, '2026-01-19')
})

test('records require valid keys, unique exercise IDs, and reasonable values', () => {
  for (const data of [{checked:['0.0','0.0']},{minutes:1441},{note:'a'.repeat(5001)},{unexpected:true}]) {
    assert.equal(isValid(first.date,data), false)
  }
  assert.equal(isValid('schedule',{start:'2026-01-06'}), false)
  assert.equal(isValid('schedule',{start:'2026-01-05',goal:3}), true)
  assert.equal(isValid('schedule',{goal:0}), false)
})
