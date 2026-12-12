import { useState } from 'react'
import { Clock3, Check, ChevronLeft, ChevronRight, Flame, NotebookPen, Settings, X } from 'lucide-react'
import { addMonth, complete, count, doneCount, fmt, isDay, monday, monthOf, move, streak, summarize, type Slot, type Entries, type Entry, type Schedule } from './model'

type DaysProps = {
  today: string
  slots: Slot[]
  entries: Entries
  open: (date: string) => void
}

export function Calendar({ today, slots, entries, open, month, setMonth }: DaysProps & {
  month: string
  setMonth: (month: string) => void
}) {
  const first = monday(month)
  const next = addMonth(month, 1)
  const rows = slots.filter(s => s.date >= month && s.date < next)
  const dates = []
  for (let d = first; d < next || monday(d) !== d; d = move(d, 1)) dates.push(d)
  return <>
    <div className="heading">
      <h1>Calendar</h1>
      <button className="text" onClick={() => setMonth(monthOf(today))}>This month</button>
    </div>
    <div className="month card">
      <div className="heading">
        <h3>{fmt(month, { month: 'long', year: 'numeric' })}</h3>
        <div className="switch">
          <button aria-label="Previous month" disabled={month <= '2000-01-01'} onClick={() => setMonth(addMonth(month, -1))}><ChevronLeft /></button>
          <button aria-label="Next month" disabled={next >= '2100-01-01'} onClick={() => setMonth(next)}><ChevronRight /></button>
        </div>
      </div>
      <div className="grid">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <span key={d}>{d}</span>)}
        {dates.map(d => {
          if (d < month || d >= next) return <span key={d} />
          const slot = rows.find(s => s.date === d)
          const done = slot && complete(slot, entries[d])
          const label = [fmt(d), slot?.title, done ? 'completed' : '', entries[d]?.note ? 'note' : ''].filter(Boolean).join(', ')
          return <button key={d} onClick={() => open(d)} aria-current={today === d ? 'date' : undefined} aria-label={label}>
            {Number(d.slice(-2))}
            {done ? <Check size={13} strokeWidth={3.4} /> : <i className={slot ? 'dot' : entries[d]?.note ? 'noted' : ''} />}
          </button>
        })}
      </div>
      <div className="key"><span><i className="dot" />Planned</span><span><Check size={15} />Done</span><span><i className="noted" />Note</span></div>
    </div>
    <section>
      <h3>Workouts</h3>
      <div className="card">
        {rows.length === 0 && <p className="empty">No workouts this month. Choose a day to write a note.</p>}
        {rows.map(s => <button key={s.date} onClick={() => open(s.date)} className="row">
          <span className="square">{Number(s.date.slice(-2))}</span>
          <span><b>{s.title}</b><small>{fmt(s.date, { weekday: 'long' })} · {s.minutes} min</small></span>
          {complete(s, entries[s.date]) ? <Check className="end done" /> : <ChevronRight className="end" size={18} />}
        </button>)}
      </div>
    </section>
  </>
}

export function Journal({ today, slots, entries, open }: DaysProps) {
  const recent = Object.keys(entries).filter(d => isDay(d) && (
    entries[d].note?.trim() || entries[d].checked?.length || entries[d].minutes !== undefined ||
    entries[d].effort !== undefined || entries[d].status
  )).sort().reverse()
  return <>
    <div className="heading">
      <h1>Journal</h1>
      <button className="round" aria-label="Write today's note" onClick={() => open(today)}><NotebookPen size={20} /></button>
    </div>
    {recent.length === 0 && <div className="card blank">
      <NotebookPen size={32} /><h3>Your first entry</h3>
      <p>What felt easy today? What would you like to try next time?</p>
      <button className="primary" onClick={() => open(today)}>Write a note</button>
    </div>}
    {recent.map(d => {
      const entry = entries[d], slot = slots.find(s => s.date === d)
      const summary = [
        slot ? doneCount(slot, entry) + ' of ' + count(slot) + ' exercises' : '',
        entry.minutes !== undefined ? entry.minutes + ' min' : '',
        entry.effort !== undefined ? 'Effort ' + entry.effort + '/10' : ''
      ].filter(Boolean).join(' · ')
      return <button className="card journal" key={d} onClick={() => open(d)}>
        <span className="heading"><small>{fmt(d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</small><ChevronRight size={18} /></span>
        <b>{slot?.title || 'Daily note'}</b>
        {summary && <small>{summary}</small>}
        {entry.note && <span className="excerpt">{entry.note}</span>}
      </button>
    })}
  </>
}

export function Insights({ today, slots, entries, settings }: Omit<DaysProps, 'open'> & { settings: () => void }) {
  const goal = entries.schedule?.goal || 1
  const { n, thisWeek } = streak(slots, entries, today, goal)
  const { total, minutes, notes, months } = summarize(slots.filter(s => s.date <= today), entries)
  return <>
    <div className="heading">
      <h1>Insights</h1><button className="round" aria-label="Settings" onClick={settings}><Settings size={20} /></button>
    </div>
    <section className="hero streak">
      <div className="eyebrow"><Flame size={17} />Weekly streak</div>
      <h2>{n} {n === 1 ? 'week' : 'weeks'}</h2>
      <div className="meta">{thisWeek >= goal ? 'Weekly goal reached' : goal === 1 ? 'Complete one session this week' : thisWeek + ' of ' + goal + ' sessions this week'}</div>
      <button onClick={settings}>Set weekly goal</button>
    </section>
    <section><h3>All time</h3>
      <div className="tiles">
        <div><Check /><strong>{total}</strong>Sessions</div>
        <div><Clock3 /><strong>{minutes}</strong>Minutes</div>
        <div><NotebookPen /><strong>{notes.length}</strong>Notes</div>
      </div>
    </section>
    <section><h3>Monthly progress</h3>
      <div className="card summary">
        {!months.length && <p>Your monthly totals will appear when the plan starts.</p>}
        {[...months].reverse().map(m => <div className="progress" key={m.month}>
          <div className="heading"><b>{fmt(m.month, { month: 'long', year: 'numeric' })}</b><b>{m.done} of {m.planned}</b></div>
          <progress aria-label={fmt(m.month, { month: 'long', year: 'numeric' })} value={m.done} max={m.planned} />
        </div>)}
      </div>
    </section>
  </>
}

type EditorProps = {
  close: () => void
  pending: boolean
  save: (data: Entry) => void
  date: string
  entry: Entry
  session?: Slot
}
export function Editor({ date, session, entry, save, close, pending }: EditorProps) {
  const [note, setNote] = useState(entry.note ?? '')
  const [minutes, setMinutes] = useState(entry.minutes?.toString() ?? '')
  const [effort, setEffort] = useState(entry.effort?.toString() ?? '')
  return <form className="editor" onSubmit={event => {
    event.preventDefault()
    const updated = { ...entry }
    if (note.trim()) updated.note = note.trim()
    else delete updated.note
    if (minutes) updated.minutes = Number(minutes)
    else delete updated.minutes
    if (effort) updated.effort = Number(effort)
    else delete updated.effort
    save(updated)
  }}>
    <header><button type="button" aria-label="Close" className="round" disabled={pending} onClick={close}><X size={21} /></button>
      <b>{fmt(date, { weekday: 'long', month: 'short', day: 'numeric' })}</b><span className="spacer" />
    </header>
    <h1>{session?.title || 'Daily note'}</h1>
    <label>Notes<textarea value={note} maxLength={5000} rows={6} onChange={e => setNote(e.target.value)} placeholder="What stood out today?" /></label>
    {session && <div className="fields">
      <label>Minutes<input type="number" inputMode="numeric" min="0" max="1440" placeholder={String(session.minutes)} value={minutes} onChange={e => setMinutes(e.target.value)} /></label>
      <label>Effort out of 10<input type="number" inputMode="numeric" min="0" max="10" placeholder="0–10" value={effort} onChange={e => setEffort(e.target.value)} /></label>
    </div>}
    <button className="primary" disabled={pending}>{pending ? 'Saving…' : 'Save entry'}</button>
  </form>
}

export function SettingsPage({ config, close, save, pending, device, exportData, locked, limit }: {
  config: Schedule; close: () => void; save: (config: Schedule) => void; pending: boolean
  device: boolean; exportData: () => void; locked: boolean; limit: number
}) {
  const [start, setStart] = useState(config.start!)
  const [goal, setGoal] = useState(config.goal || 1)
  return <form className="editor" onSubmit={e => {
    e.preventDefault()
    save({ ...config, start: monday(start), goal })
  }}>
    <header><button type="button" className="round" aria-label="Close settings" onClick={close}><X size={21} /></button></header>
    <h1>Settings</h1>
    <label>First week of the plan<input type="date" min="2000-01-03" max="2089-12-31" value={start} onChange={e => setStart(e.target.value)} disabled={locked} required /></label>
    <p>{locked ? 'The start date is fixed to keep your workout history in place.' : start ? 'Week one starts on Monday, ' + fmt(monday(start)) + '.' : 'Choose a date.'}</p>
    <label>Weekly goal<select value={goal} onChange={e => setGoal(Number(e.target.value))}>
      {Array.from({ length: limit }, (_, i) => <option key={i} value={i + 1}>{i + 1} {i ? 'sessions' : 'session'} a week</option>)}
    </select></label>
    <p>Reach your goal each week to keep your streak going.</p>
    <button className="primary" disabled={pending}>Save settings</button>
    <section className="card privacy">
      <h3>Your data</h3>
      <p>{device ? 'Entries stay in this browser. Clearing site data removes them.' : 'Your entries are saved to your account.'} Exports include your notes. Keep them private.</p>
      <button className="text" type="button" onClick={exportData}>Download journal</button>
    </section>
  </form>
}
