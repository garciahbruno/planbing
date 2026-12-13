import { BookOpen, CalendarDays, ChartNoAxesColumn, Check, ChevronLeft, ChevronRight, CircleCheck, Clock3, Dumbbell, Flame, Hand, House, ListChecks, Mountain, NotebookPen, Settings } from 'lucide-react'
import { Checklist } from './ExerciseGuide'
import { complete, count, doneCount, fingerStates, fmt, morningCheck, move, monday, pad, plannedTime, sessionTimeline, streak, updateSends, type Slot, type Guide, type Entries, type Entry, type Plan } from './model'

export const tabs = { Today: House, Calendar: CalendarDays, Journal: BookOpen, Insights: ChartNoAxesColumn }
export type Tab = keyof typeof tabs

export function Navigation({ page, go }: { page: Tab; go: (tab: Tab) => void }) {
  return <nav aria-label="Main">{(Object.keys(tabs) as Tab[]).map(name => {
    const Icon = tabs[name]
    return <button key={name} aria-current={page === name ? 'page' : undefined} onClick={() => go(name)}><Icon />{name}</button>
  })}</nav>
}

type Props = {
  today: string; slots: Slot[]; rehabs: Slot[]; entries: Entries; open: (date: string, rehab?: boolean) => void
}
export function Home({ today, slots, rehabs, entries, open, settings, calendar, goal = 1 }: Props & { settings: () => void; calendar: () => void; goal?: number }) {
  const start = monday(today)
  const week = slots.filter(x => x.date >= start && x.date < move(start, 7))
  const preview = slots.length > 0 && today < slots[0].date && (!rehabs.length || today < rehabs[0].date)
  const session = preview ? slots[0] : slots.find(x => x.date === today)
  const rehab = preview ? rehabs[0] : rehabs.find(r => r.date === today)
  const weekStart = preview ? monday(rehab?.date ?? slots[0].date) : start
  const rehabWeek = rehabs.filter(r => monday(r.date) === weekStart)
  const rehabDone = rehabWeek.filter(r => complete(r, entries[r.id])).length
  const check = morningCheck(slots,today)
  const previous = check && rehabs.find(r=>r.date===check.date && r.id===check.id)
  const upcoming = slots.filter(x => x.date > today && x.date !== session?.date)
  const scheduled = preview ? slots.filter(s => monday(s.date) === monday(slots[0].date)).length : week.length
  const checked = session ? doneCount(session, entries[session.id]) : 0
  const done = session && complete(session, entries[session.id])
  const { n, thisWeek } = streak(slots, entries, today, goal)
  const minutes = week.filter(s => s.date <= today).reduce((a, s) => a + (entries[s.id]?.minutes || 0), 0)
  return <>
    <header><div className="brand"><img width="30" height="30" alt="" src="/favicon.svg" />Planbing</div><button className="round" aria-label="Settings" onClick={settings}><Settings size={20} /></button></header>
    <div className="heading"><h1>Today</h1><button className="date" onClick={calendar}>{fmt(today, { weekday: 'short', month: 'short', day: 'numeric' })}</button></div>
    <div className="strip">{Array.from({ length: 7 }, (_, i) => {
      const day = move(start, i), s = week.find(x => x.date === day), r = rehabs.find(x => x.date === day)
      const item = s ?? r, done = item && complete(item,entries[item.id])
      return <button key={day} aria-label={[fmt(day),s?.title,r?.title,done?'completed':''].filter(Boolean).join(', ')} aria-current={today === day ? 'date' : undefined} onClick={() => open(day)}><span>{fmt(day, { weekday: 'short' })}</span><b>{Number(day.slice(-2))}</b>{done ? <Check size={13} strokeWidth={3.4} /> : !s && r ? <Hand size={13}/> : <i className={s ? 'dot' : ''} />}</button>
    })}</div>
    <div className="dashboard">
      <div className="day-plan">
      {!session && rehab ? <section className="workout-tile">
        <div className="eyebrow"><Hand size={17}/>Recovery day</div>
        <h2>{rehab.title}</h2>
        <div className="meta"><Clock3/>{plannedTime(rehab.minutes)}<span>·</span>Finger mobility<span>·</span>{doneCount(rehab,entries[rehab.id])} of {count(rehab)}</div>
        <button onClick={()=>open(today,true)}>{complete(rehab,entries[rehab.id]) ? 'Review rehab' : doneCount(rehab,entries[rehab.id]) ? 'Continue rehab' : 'Start rehab'}</button>
      </section> : <section className="workout-tile">
        <div className="eyebrow">{session?.kind === 'Gym' ? <Dumbbell size={17} /> : <Mountain size={17} />}{preview && session ? 'First workout · ' + fmt(session.date, { weekday: 'short', month: 'short', day: 'numeric' }) : session ? 'Week ' + session.week + ' · ' + session.kind : 'Recovery'}</div>
        <h2>{session?.title || 'Rest day'}</h2>
        <div className="meta">{session ? <><Clock3 />{plannedTime(session.minutes)}<span>·</span>{session.objective ? session.objective.style : session.kind}<span>·</span>{session.objective ? session.objective.overall + '/10 overall' : 'Target ' + session.effort + '/10'}</> : 'A little room to reset.'}</div>
        <button onClick={() => open(session?.date ?? today)}>{preview ? 'Preview workout' : !session ? 'Write a note' : done ? 'Review workout' : checked ? 'Continue workout' : 'Start workout'}</button>
      </section>}
      {session && rehab && <button className="card row rehab-tile" onClick={()=>open(rehab.date,true)}>
        <span className="square"><Hand size={20}/></span>
        <span><b>{rehab.title}</b><small>{preview && fmt(rehab.date)+' · '}{plannedTime(rehab.minutes)} · {complete(rehab,entries[rehab.id]) ? 'Complete' : doneCount(rehab,entries[rehab.id]) + ' of ' + count(rehab) + ' exercises'}</small></span>
        <ChevronRight className="end" size={18}/>
      </button>}
      {previous && <button className="card row rehab-tile" onClick={()=>open(previous.date,true)}>
        <span className="square"><Hand size={20}/></span>
        <span><b>Morning A2 check</b><small>{entries[previous.id]?.leftA2 && entries[previous.id]?.rightA2 ? 'Logged' : 'Check both hands'} · {fmt(previous.date)} workout</small></span>
        <ChevronRight className="end" size={18}/>
      </button>}
      </div>
      <section className="stats"><div className="heading"><h3>{preview ? 'First week' : 'This week'}</h3>
        {rehabWeek.length>0 && <span className="weekly-rehab"><Hand size={15}/>Rehab {rehabDone}/{rehabWeek.length} days</span>}
      </div><div className="tiles">
        <div><CircleCheck /><strong>{thisWeek}{scheduled > 0 && <small> / {scheduled}</small>}</strong>Sessions</div>
        <div><Clock3 /><strong>{minutes}</strong>Minutes</div>
        <div><Flame /><strong>{n}</strong>Week streak</div>
      </div></section>
      <section className="next"><div className="heading"><h3>Up next</h3><button className="text" onClick={calendar}>Calendar</button></div><div className="card">
        {upcoming.length === 0 ? <button className="row" onClick={calendar}><CalendarDays />View your calendar</button> : upcoming.slice(0, 2).map((s) => {
          const Icon = s.kind === 'Gym' ? Dumbbell : Mountain
          return <button key={s.date} className="row" onClick={() => open(s.date)}><span className={'square tone' + (s.kind === 'Gym' ? 1 : 0)}><Icon size={21} /></span><span><b>{s.title}</b><small>{fmt(s.date, { weekday: 'short', month: 'short', day: 'numeric' })} · {s.kind} · {plannedTime(s.minutes)}</small></span><ChevronRight className="end" size={18} /></button>
        })}
      </div></section>
    </div>
  </>
}

function elapsed(minutes:number) {
  return Math.floor(minutes / 60) + ':' + pad(minutes % 60)
}

function SessionPlan({session:s, cycle, free}: {session: Slot; cycle?: Plan['cycles'][number]; free:boolean}) {
  const {timing} = s
  const keyStep = !free && s.groups[1].steps.find(step => step.target)
  const effortNote = keyStep && <p className="effort-note">
    <b>{keyStep.name} · {s.effort}/10 on your hardest {s.effort === 10 ? 'try' : 'set'}</b>
    {keyStep.target}
  </p>
  const notes = <>
    <p>{s.kind === 'Gym' ? 'Gym only. Keep enough in reserve for Sunday.' : s.gate}</p>
    {cycle && <><p>{cycle.about}</p><p>{cycle.advance}</p></>}
  </>
  const week = <>Week {s.week} · {s.focus}</>
  if (!timing) return <details className="plan-note"><summary>{week}</summary>{effortNote}{notes}</details>
  return <details className="plan-note">
    <summary>Session timing · Week {s.week}{timing.phase !== 'Training' && ' · ' + timing.phase}</summary>
    <ol className="timeline" aria-label="Elapsed session time">
      {sessionTimeline(s,free).map(block => <li key={block.start} className={block.recovery ? 'recovery' : undefined}>
        <span>{elapsed(block.start)}</span>
        <b>{block.name}</b>
        <span>{block.minutes} min</span>
      </li>)}
      <li><span>{elapsed(s.minutes)}</span><b>Finish</b></li>
    </ol>
    {effortNote}
    <p>{!free && 'Blocks include set rests. '}Finish with {timing.cooldown-5} min of easy cycling and 5 min of gentle mobility.</p>
    <p>Stop early if you feel pain or lose control of a move.</p>
    <details className="week-notes">
      <summary>{week}</summary>
      {notes}
    </details>
  </details>
}

type RecordProps = { entry: Entry; update: (entry: Entry) => void; pending?: boolean }

function RehabFeedback({entry,update,pending,date}:RecordProps & {date:string}) {
  const questions = [
    {key:'leftA2', label:'Left hand'},
    {key:'rightA2', label:'Right hand'}
  ] as const
  const warning = questions.some(q=>entry[q.key] && entry[q.key]!=='Normal')
  return <section className="finger-check">
    <h3>Next morning · {fmt(move(date,1))}</h3>
    {questions.map(q => <fieldset key={q.key} disabled={pending}>
      <legend>{q.label}</legend>
      <div>{fingerStates.map(value => {
        const active = entry[q.key]===value
        return <button key={value} aria-pressed={active} onClick={()=>{
          const next = {...entry}
          if (active) delete next[q.key]
          else next[q.key]=value
          update(next)
        }}>{value}</button>
      })}</div>
    </fieldset>)}
    {warning && <p role="status" className="finger-warning">Pause hard gripping and check with a hand therapist before resuming loaded finger work.</p>}
  </section>
}

function FingerNotice({status}:{status:string}) {
  if (status==='Normal') return <p className="a2-check">Follow your hand therapist’s limits. Stop if finger sensitivity returns.</p>
  return <p className="a2-check"><b>{status==='Unknown' ? 'A2 check' : status+' · A2'}</b> {status==='Unknown' ? 'If a finger feels sore after climbing, pause' : 'Pause'} hard gripping until assessed.</p>
}

type WorkoutProps = RecordProps & {
  cycle?: Plan['cycles'][number]
  guides: Record<string,Guide>
  session: Slot
  everyCheck: (id: string) => void
  back: () => void
  note: () => void
  fingers: string
  gym?: boolean
  dailyNote?: () => void
  switchSession?: (view:'drills'|'free'|'rehab') => void
}
export function Workout({ session:s, cycle, guides, entry, everyCheck, back, note, pending, switchSession, update, fingers, gym, dailyNote }: WorkoutProps) {
  const checked = doneCount(s, entry), total = count(s,entry)
  const free = !!(entry.free && s.objective)
  const rehab = s.kind === 'Rehab'
  return <>
    <header><button className="round" aria-label="Back" onClick={back}><ChevronLeft /></button><b>{fmt(s.date, { weekday: 'long', month: 'short', day: 'numeric' })}</b><button className="round" onClick={note} aria-label="Open session notes"><NotebookPen size={20} /></button></header>
    {switchSession && <div className="session-switch" role="group" aria-label="Session options">
      <button disabled={pending} aria-pressed={!rehab && !free} onClick={()=>switchSession('drills')}>{gym ? <><Dumbbell size={16}/>Gym</> : <><ListChecks size={16}/>Drills</>}</button>
      {!gym && <button disabled={pending} aria-pressed={free} onClick={()=>switchSession('free')}><Mountain size={16}/>Free climb</button>}
      <button disabled={pending} aria-pressed={rehab} aria-label="Pulley rehab" onClick={()=>switchSession('rehab')}><Hand size={16}/>Rehab</button>
    </div>}
    <h1 className="work-title">{s.title}</h1>
    <div className="meta"><Clock3 />{plannedTime(s.minutes)}<span>·</span>
      {s.objective ? <>{free ? s.objective.venue : s.kind}<span>·</span>{s.objective.overall}/10 overall</>
        : <><ListChecks />{total} exercises<span>·</span>{rehab ? 'Optional' : 'Target '+s.effort+'/10'}</>}
    </div>
    {rehab ? <div className="rehab-notice">
      <p><b>Finger mobility</b> Use gentle, pain-free motion only. Skip if sore or swollen. Stop if symptoms increase.</p>
      <details><summary>About this routine</summary>
        <p>Six optional sessions per week. A missed day needs no make-up sets. Check with a hand therapist before adding resistance or returning to hard finger loading. A morning check cannot establish that a pulley has healed.</p>
        <a href="https://assh.my.site.com/handcare/condition/rock-climbing-injuries" target="_blank" rel="noopener noreferrer">A2 pulley injuries</a>
        <a href="https://theclimbingdoctor.com/portfolio-items/pulley-sprain-rehabilitation-program/" target="_blank" rel="noopener noreferrer">Tendon glides</a>
        <a href="https://sites.google.com/myport.ac.uk/a2pulleyinjury/evidence-based-rehab/rehabilitation-guide" target="_blank" rel="noopener noreferrer">Active finger mobility</a>
      </details>
    </div> : <>
      {s.objective && <div className={'goal-card'+(free?' free-goal':'')}>
        <div className="heading"><b>{s.objective.style}</b>{!free && <span>Hardest set {s.effort}/10</span>}</div>
        {free && <><p>{s.objective.aim}</p><p>{s.objective.finish}</p></>}
        <FingerNotice status={fingers}/>
      </div>}
      <SessionPlan session={s} cycle={cycle} free={free} />
    </>}
    {s.date !== s.original && <p className="moved-label">Moved from {fmt(s.original,{weekday:'short',month:'short',day:'numeric'})}</p>}
    <div className="progress"><div className="heading"><b>Progress</b><b>{checked === total ? "Complete" : checked + " of " + total}</b></div><progress aria-label="Exercise progress" max={total} value={checked} /></div>
    <Checklist key={free?'free':'drills'} session={s} guides={guides} entry={entry} pending={pending} everyCheck={everyCheck}
      changeSends={delta=>update(updateSends(s,entry,delta))} />
    {rehab && <RehabFeedback date={s.date} entry={entry} update={update} pending={pending}/>}
    <button className="primary" onClick={note}><NotebookPen size={18} />{rehab ? 'Rehab notes' : 'Session notes'}</button>
    {dailyNote && <button className="text daily-note" onClick={dailyNote}>Daily note</button>}
  </>
}
