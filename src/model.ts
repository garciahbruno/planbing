export type Step = { name: string; dose: string; cue?: string }
export type Group = { name: string; steps: Step[] }
export type Session = {
  offset: number; title: string; kind: string; minutes: number; effort: number; groups: Group[]
}
export type Plan = {
  start: string; cycles: { name: string; about: string; advance: string }[]
  weeks: { title: string; cycle: number; gate: string; days: Session[] }[]
}
export type Slot = Session & { date: string; week: number; cycle: number; focus: string; gate: string }
export type Entry = {
  checked?: string[]; note?: string; ready?: string; minutes?: number; effort?: number
  status?: string; after?: string; during?: string; pump?: number; recovery?: number; finish?: number
}
export type Schedule = { start?: string; waits?: number[]; goal?: number }
export type RecordData = Entry & Schedule
export type Entries = Record<string, RecordData>
export type StorageMode = "account" | "device" | "signed-out"
export const pad = (n: number) => String(n).padStart(2, "0")
export const keyOf = (d: Date) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-")
export const dateOf = (s: string) => new Date(s + "T12:00:00")
export const todayKey = () => keyOf(new Date())
export function isDay(s: string) {
  return /^20\d\d-\d\d-\d\d$/.test(s) && keyOf(dateOf(s)) === s
}
export function move(s: string, n: number) {
  const d = dateOf(s); d.setDate(d.getDate() + n); return keyOf(d)
}
export function monday(s: string) { return move(s, -((dateOf(s).getDay() + 6) % 7)) }
export function fmt(s: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  return dateOf(s).toLocaleDateString("en-US", opts)
}
export const monthOf = (s: string) => s.slice(0, 7) + "-01"
export const addMonth = (s: string, n: number) => { const d = dateOf(monthOf(s)); d.setMonth(d.getMonth() + n); return keyOf(d) }
export function expand(plan: Plan, config: Schedule) {
  let start = config.start || plan.start
  return plan.weeks.map(({ cycle, title, gate, days }, i) => {
    start = move(start, (i === 0 ? 0 : 7) + 7 * (config.waits?.[i] || 0))
    const first = start
    return {
      first, title, gate, cycle, week: i + 1, days: days.filter(s => s.minutes > 0).map(s => ({
        ...s, date: move(first, s.offset), week: i + 1, cycle, focus: title, gate
      }))
    }
  })
}
export const count = (s: Session) => s.groups.reduce((a, g) => a + g.steps.length, 0)
export function ids(s: Session) { return s.groups.flatMap((g, i) => g.steps.map((_, j) => i + "." + j)) }
export const doneCount = (s: Session, e: Entry = {}) => ids(s).filter(id => e.checked?.includes(id)).length
export const complete = (s: Session, e: Entry = {}) => count(s) > 0 && doneCount(s, e) === count(s) && !["Stopped", "Skipped", "Shortened"].includes(e.status || "")
export function toggle(s: Session, entry: Entry, id: string): Entry {
  const checked = new Set(entry.checked || [])
  if (checked.has(id)) checked.delete(id); else if (ids(s).includes(id)) checked.add(id)
  const updated = { ...entry, checked: Array.from(checked) }
  if (updated.checked.length === count(s) || updated.status === "Skipped") delete updated.status
  return updated
}
export function streak(slots: Slot[], entries: Entries, today: string, goal = 1) {
  const results = new Map<string, number>()
  for (const s of slots) if (s.date <= today && complete(s, entries[s.date])) {
    const key = monday(s.date); results.set(key, 1 + (results.get(key) ?? 0))
  }
  let current = monday(today), n = 0
  const thisWeek = results.get(current) || 0
  if (thisWeek < goal) current = move(current, -7)
  while ((results.get(current) || 0) >= goal) { n++; current = move(current, -7) }
  return { n, thisWeek }
}
export function summarize(slots: Slot[], entries: Entries) {
  const groups = new Map<string, { month: string, planned: number, done: number }>()
  let total = 0, minutes = 0
  for (const s of slots) {
    const month = monthOf(s.date), data = groups.get(month) || { month, planned: 0, done: 0 }
    data.planned++
    if (complete(s, entries[s.date])) { data.done++; total++ }
    minutes += entries[s.date]?.minutes || 0
    groups.set(month, data)
  }
  const notes = Object.keys(entries).filter(k => isDay(k) && entries[k].note?.trim()).sort().reverse()
  return { months: [...groups.values()], total, minutes, notes }
}
export function canShift(original: Slot[], changed: Slot[], entries: Entries) {
  return original.every((slot, i) => {
    if (slot.date === changed[i]?.date) return true
    const e = entries[slot.date] || {}
    return Object.entries(e).every(([k, v]) => k === "note" || v == null || v === "" || (Array.isArray(v) && !v.length))
  })
}
export function isValid(key: string, data: unknown): data is RecordData {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false
  const pairs = Object.entries(data)
  if (key === "schedule") return pairs.every(([k, v]) => {
    if (k === "start") return typeof v === "string" && isDay(v) && monday(v) === v && v < "2090"
    if (k === "goal") return Number.isInteger(v) && v >= 1 && v <= 4
    return k === "waits" && Array.isArray(v) && v.length <= 24 && v.every(n => Number.isInteger(n) && n >= 0 && n <= 12)
  })
  if (!isDay(key)) return false
  return pairs.every(([k, v]) => {
    if (k === "note") return typeof v === "string" && v.length <= 5000
    if (k === "checked") return Array.isArray(v) && v.length <= 128 && new Set(v).size === v.length && v.every(x => typeof x === "string" && /^\d{1,2}\.\d{1,2}$/.test(x))
    if (k === "minutes") return Number.isInteger(v) && v >= 0 && v <= 1440
    if (["effort", "pump", "recovery", "finish"].includes(k)) return Number.isInteger(v) && v >= 0 && v <= 10
    if (k === "ready") return ["Great", "OK", "Bad"].includes(v)
    if (k === "during") return ["Clear", "Pain"].includes(v)
    if (k === "after") return ["Better", "Same", "Worse"].includes(v)
    if (k === "status") return ["Shortened", "Skipped", "Stopped"].includes(v)
    return false
  })
}
