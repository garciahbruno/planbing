import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  ArrowLeftRight, CalendarClock, Check, ChevronLeft, ChevronRight, Dumbbell,
  GripVertical, Hand, Mountain, RotateCcw, X
} from 'lucide-react'
import {
  addMonth, complete, count, doneCount, fmt, isDay, monday, monthOf, move, plannedTime, reschedule,
  type Entries, type Schedule, type Slot
} from './model'

type Props = {
  today: string
  slots: Slot[]
  rehabs: Slot[]
  entries: Entries
  open: (date: string, rehab?: boolean) => void
  month: string
  setMonth: (date: string) => void
  save: (schedule: Schedule, after: () => void) => void
  pending: boolean
}
type Pointer = { id: number; slot: Slot; x: number; y: number; active: boolean }
type Drag = { slot: Slot; x: number; y: number; over?: string }
type Swap = { source: Slot; other: Slot }
type Receipt = { message: string; before: Schedule; month: string }

const label = (day: string) => fmt(day, {weekday:'short',month:'short',day:'numeric'})
const monthLabel = (day: string) => fmt(day,{month:'long',year:'numeric'})
const dateAt = (x:number,y:number) => document.elementFromPoint(x,y)
  ?.closest<HTMLElement>('[data-calendar-date]')?.dataset.calendarDate

export function Calendar({today, slots, rehabs, entries, open, month, setMonth, save, pending}: Props) {
  const [chosen, setChosen] = useState<Slot>()
  const [drag, setDrag] = useState<Drag>()
  const [swap, setSwap] = useState<Swap>()
  const [receipt, setReceipt] = useState<Receipt>()
  const [message, setMessage] = useState('')
  const pointer = useRef<Pointer | null>(null)
  const ignoreClick = useRef(false)
  const card = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const schedule = entries.schedule
  const byDate = new Map(slots.map(s=>[s.date,s]))
  const rehabByDate = new Map(rehabs.map(r=>[r.date,r]))
  const next = addMonth(month,1)
  const inMonth = (s:Slot)=>s.date>=month && s.date<next
  const workouts = slots.filter(inMonth)
  const routines = rehabs.filter(inMonth)
  const rows = [...workouts,...routines.filter(r=>!byDate.has(r.date))].sort((a,b)=>a.date.localeCompare(b.date))
  const moving = drag?.slot ?? chosen
  const dates: string[] = []
  for(let d=monday(month); d<next || monday(d)!==d; d=move(d,1)) dates.push(d)

  function cancel() {
    pointer.current = null
    setChosen(undefined)
    setDrag(undefined)
    setSwap(undefined)
    setMessage('')
  }

  useEffect(() => {
    if(swap) dialog.current?.showModal()
    else dialog.current?.close()
  },[swap])

  useEffect(() => {
    const keyDown = (e: KeyboardEvent) => { if(e.key === 'Escape') cancel() }
    const blur = () => { pointer.current = null; setDrag(undefined) }
    window.addEventListener('keydown',keyDown)
    window.addEventListener('blur',blur)
    return () => {
      window.removeEventListener('keydown',keyDown)
      window.removeEventListener('blur',blur)
    }
  },[])

  // Scroll the page when dragging a workout from below the visible calendar.
  const edge = drag ? drag.y < 65 ? -1 : drag.y > window.innerHeight-55 ? 1 : 0 : 0
  useEffect(() => {
    if (!edge) return
    const timer = window.setInterval(()=>{
      const old = window.scrollY
      window.scrollBy(0,edge*12)
      if (window.scrollY !== old) {
        setDrag(d=>d && {...d,over:dateAt(d.x,d.y)})
      }
    },16)
    return ()=>window.clearInterval(timer)
  },[edge])

  function startPicking(slot:Slot) {
    if (pending) return
    if (chosen?.id === slot.id) { cancel(); return }
    setReceipt(undefined)
    setMessage('')
    setChosen(slot)
    if (card.current) {
      const rect = card.current.getBoundingClientRect()
      if (rect.top < 0 || rect.bottom > window.innerHeight - 80)
        card.current.scrollIntoView({block:'start'})
      card.current.querySelector<HTMLButtonElement>('[data-calendar-date="'+slot.date+'"]')?.focus({preventScroll:true})
    }
  }

  function place(source:Slot,target:string,confirmed=false) {
    if (pending || !isDay(target)) return
    if (source.date === target) { cancel(); return }
    const other = byDate.get(target)
    setReceipt(undefined)
    if (other && !confirmed) {
      setSwap({source,other})
      return
    }
    const updated = reschedule(schedule,slots,source.id,target,confirmed)
    cancel()
    save(updated,()=>{
      setMonth(monthOf(target))
      setReceipt({
        before:schedule, month:monthOf(source.date),
        message:other ? 'Swapped '+fmt(source.date)+' and '+fmt(target) : source.title+' moved to '+label(target)
      })
    })
  }

  function chooseDate(d:string) {
    if (pending) return
    if (chosen) place(chosen,d)
    else if (monthOf(d) !== month) setMonth(monthOf(d))
    else open(d)
  }

  // Use a small threshold so a tap still opens a workout. Capture permits a
  // single gesture across rows, the month grid and touch screens.
  function begin(e:ReactPointerEvent<HTMLButtonElement>,slot?:Slot,mouseOnly=false) {
    if (!slot || pending || chosen || e.button!==0 || !e.isPrimary ||
      (mouseOnly && e.pointerType!=='mouse')) return
    pointer.current={id:e.pointerId,slot,x:e.clientX,y:e.clientY,active:false}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function track(e:ReactPointerEvent) {
    const p = pointer.current
    if (!p || p.id!==e.pointerId) return
    if (!p.active && Math.hypot(e.clientX-p.x,e.clientY-p.y)<7) return
    p.active=true
    e.preventDefault()
    setReceipt(undefined)
    setMessage('')
    setDrag({slot:p.slot,x:e.clientX,y:e.clientY,over:dateAt(e.clientX,e.clientY)})
  }
  function end(e:ReactPointerEvent) {
    const p = pointer.current
    if (!p || p.id !== e.pointerId) return
    pointer.current=null
    setDrag(undefined)
    if (!p.active) return
    ignoreClick.current=true
    const target=dateAt(e.clientX,e.clientY)
    if(target) place(p.slot,target)
    else setMessage('Drop on a calendar date to move the workout.')
  }
  function abort(e:ReactPointerEvent) {
    if (pointer.current?.id===e.pointerId) {
      pointer.current=null
      setDrag(undefined)
    }
  }
  const events = {
    onPointerDownCapture:()=>{ignoreClick.current=false},
    onPointerMove:track,onPointerUp:end,onPointerCancel:abort,onLostPointerCapture:abort,
    onClickCapture:(e:React.MouseEvent)=>{
      if (ignoreClick.current && e.detail!==0) {
        ignoreClick.current=false
        e.preventDefault()
        e.stopPropagation()
      }
    }
  }

  const hovered = drag?.over ? byDate.get(drag.over) : undefined
  const dragHint = drag?.over ? ((hovered && hovered.id!==drag.slot.id ? 'Swap · ' : '')+label(drag.over)) : 'Drop on a date'
  return <>
    <div className="heading">
      <h1>Calendar</h1>
      <button className="text" onClick={()=>setMonth(monthOf(today))}>This month</button>
    </div>
    <div className="month card" ref={card} {...events}>
      <div className="heading">
        <h3>{monthLabel(month)}</h3>
        <div className="switch">
          <button aria-label="Previous month" disabled={month<='2000-01-01'} onClick={()=>setMonth(addMonth(month,-1))}><ChevronLeft/></button>
          <button aria-label="Next month" disabled={next>='2100-01-01'} onClick={()=>setMonth(next)}><ChevronRight/></button>
        </div>
      </div>
      <div className={'grid'+(moving?' moving':'')} aria-label="Training dates">
        {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><span key={d}>{d}</span>)}
        {dates.map(d=>{
          if(!isDay(d)) return <span key={d}/>
          const s=byDate.get(d)
          const rehab=rehabByDate.get(d)
          const done=s && complete(s,entries[s.id])
          const rehabDone=rehab && complete(rehab,entries[rehab.id])
          const note=entries[d]?.note || (s && entries[s.id]?.note) || (rehab && entries[rehab.id]?.note)
          const outside=d<month || d>=next
          const cls=[s ? s.kind==='Gym'?'gym-day':'climb-day':rehab?'rehab-day':'',outside?'outside':'',
            moving && s?.id===moving.id?'origin':'',drag?.over===d?'dropover':'',done || (!s && rehabDone)?'finished':''].filter(Boolean).join(' ')
          const title=[label(d),s?.title,s?.kind,done?'workout completed':'',rehab?.title,rehabDone?'rehab completed':'',note?'note':''].filter(Boolean).join(', ')
          return <button key={d} className={cls} data-calendar-date={d}
            aria-current={today===d?'date':undefined} aria-label={title} title={title}
            onContextMenu={e=>{if(s)e.preventDefault()}} onPointerDown={e=>begin(e,s)} onClick={()=>chooseDate(d)}>
            {Number(d.slice(-2))}
            <span className="marker">
              {done?<Check size={14} strokeWidth={3}/>:s?.kind==='Gym'?<Dumbbell size={14}/>:s?<Mountain size={14}/>:null}
              {rehab && (rehabDone?<Check size={13} strokeWidth={3}/>:<Hand size={13}/>)}
              {note && <i className="noted"/>}
            </span>
          </button>
        })}
      </div>
      <div className="key">
        <span><Mountain size={15}/>Climb</span>
        <span><Dumbbell size={15}/>Gym</span>
        <span><Hand size={15}/>Rehab</span>
        <span><Check size={15}/>Done</span>
        <span><i className="noted"/>Note</span>
      </div>
      <div className="move-info" role="status" aria-live="polite">
        {pending ? 'Saving your schedule…' : chosen ? <>
          <span><b>{chosen.title}</b>Choose a date in any month.</span>
          <button className="text" onClick={cancel}>Cancel</button>
        </> : receipt ? <>
          <span>{receipt.message}</span>
          <button className="text" onClick={()=>save(receipt.before,()=>{
            setReceipt(undefined);setMessage('Move undone.');setMonth(receipt.month)
          })}><RotateCcw size={15}/>Undo</button>
        </> : <><CalendarClock size={19}/><span>{message || 'Drag a workout to a new date or tap Move. Rehab is scheduled six days a week.'}</span></>}
      </div>
    </div>
    <section className="agenda" {...events}>
      <div className="heading"><h3>Schedule</h3><span>{workouts.length} workouts · {routines.length} rehab days</span></div>
      <div className="card">
        {!rows.length && <p className="empty">No workouts this month. Choose a day to write a note.</p>}
        {rows.map(s=>{
          const gym=s.kind==='Gym', done=complete(s,entries[s.id]), rehab=rehabByDate.get(s.date)
          if(s.kind==='Rehab') return <div className="practice rehab-only" key={s.id}>
            <button className="row" onClick={()=>chosen?place(chosen,s.date):open(s.date,true)}>
              <span className="square">
                <small>{fmt(s.date,{weekday:'short'})}</small><b>{Number(s.date.slice(-2))}</b>
              </span>
              <span className="what"><b>{s.title}</b>
                <small>{plannedTime(s.minutes)} · {done?'Done':doneCount(s,entries[s.id])+' of '+count(s)+' exercises'}</small>
              </span>
              <Hand className="end" size={18}/>
            </button>
          </div>
          return <div className={'practice'+(moving?.id===s.id?' selected':'')} key={s.id}>
            <button className="row" onPointerDown={e=>begin(e,s,true)}
              onClick={()=>chosen?place(chosen,s.date):open(s.date)}>
              <span className={'square'+(gym?' tone1':'')}>
                <small>{fmt(s.date,{weekday:'short'})}</small><b>{Number(s.date.slice(-2))}</b>
              </span>
              <span className="what"><b>{s.title}</b>
                <small>{s.kind} · {plannedTime(s.minutes)}{done?' · Done':''}</small>
                {s.date!==s.original && <small className="was">Moved from {fmt(s.original)}</small>}
              </span>
            </button>
            <button className="move-handle" aria-label={'Move '+s.title+' from '+label(s.date)}
              title="Drag to a day or click to choose a date" disabled={pending}
              onPointerDown={e=>begin(e,s)} onContextMenu={e=>e.preventDefault()} onClick={()=>startPicking(s)}>
              <GripVertical size={18}/><span>Move</span>
            </button>
            {rehab && <button className="rehab-row" onClick={()=>chosen?place(chosen,s.date):open(s.date,true)}>
              <Hand size={15}/><b>{rehab.title}</b><span>{plannedTime(rehab.minutes)}</span>
              <span className="rh-progress">{complete(rehab,entries[rehab.id]) ? 'Done' : doneCount(rehab,entries[rehab.id])+' / '+count(rehab)}</span>
              <ChevronRight size={15}/>
            </button>}
          </div>
        })}
      </div>
    </section>
    {drag && <div className="drag-copy" aria-hidden="true" style={{
      left:Math.min(Math.max(118,drag.x),window.innerWidth-118),top:drag.y>100 ? drag.y-84 : drag.y+24
    }}>
      <b>{drag.slot.title}</b><span>{dragHint}</span>
    </div>}
    <dialog ref={dialog} className="exchange" aria-labelledby="swap-title" onCancel={cancel}>
      {swap && <>
        <div className="heading"><h3 id="swap-title">Swap workouts?</h3>
          <button aria-label="Close" className="round" onClick={cancel}><X size={20}/></button>
        </div>
        <div className="swap-line"><b>{swap.source.title}</b><span>{label(swap.other.date)}</span></div>
        <ArrowLeftRight size={19}/>
        <div className="swap-line"><b>{swap.other.title}</b><span>{label(swap.source.date)}</span></div>
        <p>Notes, progress and any pulley rehab stay with each workout.</p>
        <div className="swap-actions">
          <button className="text" onClick={cancel}>Cancel</button>
          <button className="primary" onClick={()=>place(swap.source,swap.other.date,true)}>Swap workouts</button>
        </div>
      </>}
    </dialog>
  </>
}
