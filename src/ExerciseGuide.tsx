import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronRight, Crosshair, Minus, Plus, ScanLine, X } from 'lucide-react'
import { Movement } from './Movement'
import { freeId, plannedTime, type Entry, type Guide, type Slot, type Step } from './model'

type Selection = {step: Step, id: string}
type ChecklistProps = {
  session: Slot
  guides: Record<string, Guide>
  entry: Entry
  pending?: boolean
  everyCheck: (id: string) => void
  changeSends: (change: 1 | -1) => void
}

function Instructions({step, guide, effort, done, pending, complete, close}: {
  step: Step
  guide: Guide
  effort: number
  done: boolean
  pending?: boolean
  complete: () => void
  close: () => void
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const panel = modal.current!
    panel.showModal()
    return () => panel.close()
  }, [])
  return <dialog ref={modal} className="exercise-sheet" aria-labelledby={titleId}
    onCancel={close} onClick={e=>{if (e.target === e.currentTarget) close()}}>
    <div className="sheet-body">
      <header>
        <div>
          <h2 id={titleId}>{step.name}</h2>
          {step.dose && <p>{step.dose}</p>}
        </div>
        <button className="round" aria-label="Close exercise guide" onClick={close}><X size={20}/></button>
      </header>
      <Movement guide={guide} />
      <div className="how">
        <p>{guide.how}</p>
        {step.target && <p className="effort-note"><b>Target {effort}/10 on your hardest {effort === 10 ? 'try' : 'set'}</b>{step.target}</p>}
        {step.pace && <p><b>{step.minutes} min block</b> · {step.pace}</p>}
        {step.cue && <p>{step.cue}</p>}
      </div>
      <div className="body-cue">
        <ScanLine size={20}/>
        <div><h3>What to feel</h3><p>{guide.feel}</p></div>
      </div>
      <div className="body-cue">
        <Crosshair size={20}/>
        <div><h3>Focus on</h3><p>{guide.focus}</p></div>
      </div>
      <button className="primary" disabled={pending} onClick={done ? close : complete}>
        {done ? 'Back to session' : <><Check size={18}/>Mark complete</>}
      </button>
    </div>
  </dialog>
}

// Keep the checkbox and the instruction button separate for touch and keyboard users.
export function Checklist({session, guides, entry, pending, everyCheck, changeSends}: ChecklistProps) {
  const [selected,setSelected] = useState<Selection>()
  const free = !!session.objective && entry.free
  const [warmupOpen,setWarmupOpen] = useState(!free)
  const warmupId = useId()
  return <>
    {session.groups.map((g,i) => free && i===1 ? null : <section key={g.name}>
      <h3>{i===0 && session.kind!=='Rehab' ? <button className="warmup-heading" aria-expanded={warmupOpen}
        aria-controls={warmupId} onClick={()=>setWarmupOpen(!warmupOpen)}>
        {g.name}{g.minutes && ' · ' + g.minutes + ' min'}
        <span>{g.steps.filter((_,j)=>entry.checked?.includes('0.'+j)).length} / {g.steps.length}
          <ChevronDown size={18}/></span>
      </button> : g.name}</h3>
      <div className="card checklist" id={i===0 ? warmupId : undefined} hidden={i===0 && !warmupOpen}>
        {g.steps.map((step,j) => {
          const id = i + '.' + j
          const checked = entry.checked?.includes(id) ?? false
          return <div key={id} className={step.sendGoal ? 'exercise board-drill' : 'exercise'}>
            <button className="exercise-check" role="checkbox" disabled={pending}
              aria-label={step.name} aria-checked={checked} onClick={()=>everyCheck(id)}>
              <span className="box">{checked && <Check size={16} strokeWidth={3} />}</span>
            </button>
            <button className="exercise-info" aria-haspopup="dialog" onClick={()=>setSelected({step,id})}>
              <span><b>{step.name}</b>{step.dose && <small>{step.dose}</small>}</span>
              <ChevronRight className="end" size={18} />
            </button>
            {step.sendGoal && <div className="send-tally">
              <button aria-label="Remove one V4 send" disabled={pending || !entry.sends} onClick={()=>changeSends(-1)}><Minus size={18}/></button>
              <output aria-live="polite">{entry.sends || 0} / {step.sendGoal} sends</output>
              <button aria-label="Add one V4 send" disabled={pending || (entry.sends||0)>=step.sendGoal} onClick={()=>changeSends(1)}><Plus size={18}/></button>
            </div>}
          </div>
        })}
      </div>
    </section>)}
    {free && session.timing && <section>
      <h3>Free climb</h3>
      <button className="row card free-check" role="checkbox" disabled={pending}
        aria-checked={entry.checked?.includes(freeId) ?? false} onClick={()=>everyCheck(freeId)}>
        <span className="box">{entry.checked?.includes(freeId) && <Check size={16} strokeWidth={3}/>}</span>
        <span><b>{session.objective?.style}</b>
          <small>{plannedTime(session.minutes-session.groups[0].minutes!-session.timing.cooldown)} including rests</small>
        </span>
      </button>
    </section>}
    {selected && <Instructions step={selected.step} guide={guides[selected.step.name]} effort={session.effort}
      pending={pending} done={entry.checked?.includes(selected.id) ?? false}
      complete={()=>{everyCheck(selected.id);setSelected(undefined)}} close={()=>setSelected(undefined)} />}
  </>
}
