import test from 'node:test'
import assert from 'node:assert/strict'
import { sample } from '../src/sample.ts'
import {
  complete, doneCount, expand, fingerStatus, freeId, ids, isValid, monday, morningCheck, move, rehabSchedule,
  reschedule, sessionsWithRehab, sessionTimeline, summarize, toggle, updateSends, validSchedule
} from '../src/model.ts'

const plan = sample('2026-01-05')
const days = (schedule = {}) => expand(plan, schedule).flatMap(w => w.days)
const sessions = days()
const [first, second, gym, board] = sessions

test('every exercise has instructions and each climbing option fits the same time budget', () => {
  assert.equal(sessions.length, 16)
  for (const s of sessionsWithRehab(sessions)) {
    for (const step of s.groups.flatMap(g => g.steps)) {
      const guide = plan.guides[step.name]
      assert.ok(guide?.figure && guide.how && guide.feel && guide.focus, step.name)
    }
    if (s.kind === 'Gym' || s.kind === 'Rehab') {
      assert.equal(s.objective, undefined)
      assert.equal(s.rehab, undefined)
      continue
    }
    const {venue, style, overall, aim, finish} = s.objective
    assert.ok(venue && style && overall > 0 && overall <= s.effort && aim && finish)
    assert.ok(s.rehab)
    for (const free of [true, false]) {
      const steps = sessionTimeline(s, free)
      assert.equal(steps.reduce((t, step) => t + step.minutes, 0), s.minutes)
      assert.equal(steps.filter(x => x.name === 'Free climb with rests').length, Number(free))
    }
  }
})

test('free climbing shares warm-up checks and leaves drill progress untouched', () => {
  const warmup = ids(first).filter(k => k.startsWith('0.'))
  const drills = toggle(first, { checked: warmup }, '1.0')
  const free = toggle(first, { ...drills, free: true }, freeId)
  assert.ok(complete(first, free))
  assert.equal(doneCount(first, { ...free, free: false }), warmup.length + 1)
  assert.equal(complete(first, { ...free, free: false }), false)
  assert.equal(toggle(first, drills, freeId), drills)
  assert.deepEqual(ids(gym, { free:true }), ids(gym))
})

test('board tally completes just the target exercise and supports undo', () => {
  const goal = board.groups[1].steps[1].sendGoal
  let entry = {note: 'One more try'}
  for (let i = 0; i < goal + 1; ++i) entry = updateSends(board, entry, 1)
  assert.equal(entry.sends, goal)
  assert.deepEqual(entry.checked, ['1.1'])
  assert.equal(complete(board, entry), false)
  entry = updateSends(board, entry, -1)
  assert.deepEqual(entry.checked, [])
  assert.equal(entry.note, 'One more try')
  assert.equal(isValid(board.id, entry), true)
})

test('swapping practices carries the rehab record and next-day check together', () => {
  assert.throws(() => reschedule({}, sessions, first.id, gym.date), /already/)
  const swap = reschedule({}, sessions, first.id, gym.date, true)
  assert.ok(validSchedule(plan, swap))
  const moved = days(swap)
  assert.equal(moved[2].date, first.date)
  assert.equal(moved[0].rehab.date, gym.date)
  assert.equal(morningCheck(moved, move(gym.date, 1)).id, first.rehab.id)
  assert.equal(morningCheck(moved, move(first.date, 1)), undefined)
  assert.deepEqual(reschedule(swap, moved, first.id, first.original, true), {})
})

test('rehab is independent of workout volume and hands are tracked separately', () => {
  const log = { checked: ids(first.rehab), leftA2:'Sensitive', minutes:5 }
  const journal = { [first.rehab.id]:log, [second.rehab.id]:{ rightA2:'Normal' } }
  assert.ok(isValid(first.rehab.id, log))
  assert.equal(isValid(first.id, log), false)
  assert.ok(complete(first.rehab, log))
  assert.equal(summarize(sessions, journal).total, 0)
  assert.equal(summarize(sessions, journal).minutes, 0)
  assert.equal(fingerStatus(sessions, journal, second.date), 'Left hand')
  journal[second.rehab.id].leftA2 = 'Normal'
  assert.equal(fingerStatus(sessions, journal, second.date), 'Normal')
})

test('six optional routines a week cover gym and rest days while preserving workout goals', () => {
  const schedule = (config = {}) => rehabSchedule(expand(plan, config), plan.pulleyRehab)
  const rs = schedule()
  assert.equal(rs.length, 24)
  assert.deepEqual(rs.slice(0,6).map(r => r.date), [0,1,2,3,4,6].map(offset => move(plan.start, offset)))
  const log = Object.fromEntries(rs.map(r => [r.id, { checked: ids(r), minutes: r.minutes }]))
  assert.equal(summarize(sessions, log).total, 0)
  assert.equal(summarize(sessions, log).minutes, 0)
  for (const r of rs) assert.ok(isValid(r.id, log[r.id]))
  for (const offset of [0, 2, 4, 5, 9, 12, 29]) {
    const moved = schedule(reschedule({}, sessions, first.id, move(plan.start,offset), true))
    assert.equal(new Set(moved.map(r => r.date)).size, rs.length)
    assert.deepEqual(moved.map(r => r.id).sort(), Object.keys(log).sort())
    for (const week of expand(plan, {})) {
      assert.equal(moved.filter(r => monday(r.date) === week.first).length, 6)
    }
  }
})
