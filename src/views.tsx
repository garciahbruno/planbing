import { BookOpen, CalendarDays, ChartNoAxesColumn, Check, ChevronLeft, ChevronRight, CircleCheck, Clock3, Dumbbell, Flame, House, ListChecks, Mountain, NotebookPen, Settings } from 'lucide-react'
import { complete, count, doneCount, fmt, move, monday, streak, type Slot, type Entries, type Entry } from './model'

export const tabs = { Today: House, Calendar: CalendarDays, Journal: BookOpen, Insights: ChartNoAxesColumn }
export type Tab = keyof typeof tabs

export function Navigation({ page, go }: { page: Tab; go: (tab: Tab) => void }) {
  return <nav aria-label="Main">{(Object.keys(tabs) as Tab[]).map(name => {
    const Icon = tabs[name]
    return <button key={name} aria-current={page === name ? 'page' : undefined} onClick={() => go(name)}><Icon />{name}</button>
  })}</nav>
}

type Props = {
  today: string; slots: Slot[]; entries: Entries; open: (date: string) => void
}
export function Home({ today, slots, entries, open, settings, calendar, goal = 1 }: Props & { settings: () => void; calendar: () => void; goal?: number }) {
  const start = monday(today)
  const week = slots.filter(x => x.date >= start && x.date < move(start, 7))
  const upcoming = slots.filter(x => x.date > today)
  const session = slots.find(x => x.date === today)
  const checked = session ? doneCount(session, entries[today]) : 0
  const done = session && complete(session, entries[today])
  const { n, thisWeek } = streak(slots, entries, today, goal)
  const minutes = week.filter(s => s.date <= today).reduce((a, s) => a + (entries[s.date]?.minutes || 0), 0)
  return <>
    <header><div className="brand"><img width="30" height="30" alt="" src="/favicon.svg" />Planbing</div><button className="round" aria-label="Settings" onClick={settings}><Settings size={20} /></button></header>
    <div className="heading"><h1>Today</h1><button className="date" onClick={calendar}>{fmt(today, { weekday: 'short', month: 'short', day: 'numeric' })}</button></div>
    <div className="strip">{Array.from({ length: 7 }, (_, i) => {
      const day = move(start, i), s = week.find(x => x.date === day), done = s && complete(s, entries[day])
      return <button key={day} aria-label={fmt(day) + (done ? ', completed' : s ? ', ' + s.title : '')} aria-current={today === day ? 'date' : undefined} onClick={() => open(day)}><span>{fmt(day, { weekday: 'short' })}</span><b>{Number(day.slice(-2))}</b>{done ? <Check size={13} strokeWidth={3.4} /> : <i className={s ? 'dot' : ''} />}</button>
    })}</div>
    <div className="dashboard">
      <section className="hero">
        <div className="eyebrow"><Mountain size={17} />{session ? 'Week ' + session.week + ' · ' + session.kind : 'Recovery'}</div>
        <h2>{session?.title || 'Rest day'}</h2>
        <div className="meta">{session ? <><Clock3 />{session.minutes} min<span>·</span>{count(session)} exercises</> : 'A little room to reset.'}</div>
        <button onClick={() => open(today)}>{!session ? 'Write a note' : done ? 'Review workout' : checked ? 'Continue workout' : 'Start workout'}</button>
      </section>
      <section className="stats"><h3>This week</h3><div className="tiles">
        <div><CircleCheck /><strong>{thisWeek}<small> / {week.length}</small></strong>Sessions</div>
        <div><Clock3 /><strong>{minutes}</strong>Minutes</div>
        <div><Flame /><strong>{n}</strong>Week streak</div>
      </div></section>
      <section className="next"><div className="heading"><h3>Up next</h3><button className="text" onClick={calendar}>Calendar</button></div><div className="card">
        {upcoming.length === 0 ? <button className="row" onClick={calendar}><CalendarDays />View your calendar</button> : upcoming.slice(0, 2).map((s, i) => {
          const Icon = s.kind === 'Strength' ? Dumbbell : Mountain
          return <button key={s.date} className="row" onClick={() => open(s.date)}><span className={'square tone' + i}><Icon size={21} /></span><span><b>{s.title}</b><small>{fmt(s.date, { weekday: 'short', month: 'short', day: 'numeric' })} · {s.minutes} min</small></span><ChevronRight className="end" size={18} /></button>
        })}
      </div></section>
    </div>
  </>
}

export function Workout({ session: s, entry, everyCheck, back, note, pending }: { pending?: boolean; session: Slot; entry: Entry; everyCheck: (id: string) => void; back: () => void; note: () => void }) {
  const checked = doneCount(s, entry), total = count(s)
  return <>
    <header><button className="round" aria-label="Back" onClick={back}><ChevronLeft /></button><b>{fmt(s.date, { weekday: 'long', month: 'short', day: 'numeric' })}</b><button className="round" onClick={note} aria-label="Open session notes"><NotebookPen size={20} /></button></header>
    <h1 className="work-title">{s.title}</h1>
    <div className="meta"><Clock3 />{s.minutes} min<span>·</span><ListChecks />{total} exercises</div>
    <div className="progress"><div className="heading"><b>Progress</b><b>{checked === total ? "Complete" : checked + " of " + total}</b></div><progress aria-label="Exercise progress" max={total} value={checked} /></div>
    {s.groups.map((g, i) => <section key={i}><h3>{g.name}</h3><div className="card">
      {g.steps.map((x, j) => {
        const id = i + '.' + j, selected = entry.checked?.includes(id) ?? false
        return <button key={id} className="row exercise" role="checkbox" disabled={pending} aria-checked={selected} onClick={() => everyCheck(id)}>
          <span className="box">{selected && <Check size={16} strokeWidth={3} />}</span>
          <span><b>{x.name}</b><small>{x.dose}</small>{x.cue && <small>{x.cue}</small>}</span>
        </button>
      })}
    </div></section>)}
    <button className="primary" onClick={note}><NotebookPen size={18} />Session notes</button>
  </>
}
