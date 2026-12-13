'use client'

import { useEffect, useRef, useState } from 'react'
import { Calendar } from './Calendar'
import { Editor, Insights, Journal, SettingsPage } from './pages'
import { Home, Navigation, Workout, type Tab } from './views'
import { canShift, chronological, expand, fingerStatus, rehabSchedule, validSchedule, isDay, monthOf, move, todayKey, toggle, type Entries, type Plan, type RecordData, type StorageMode } from './model'
import { accountStorage, deviceStorage } from './storage'

type Panel = 'workout' | 'note' | 'settings'
type Overlay = { panel: Panel, date: string, fromWorkout?: boolean, daily?: boolean, rehab?: boolean, free?: boolean }

function exportJournal(entries: Entries) {
  const file = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.download = 'planbing-backup-' + todayKey() + '.json'
  link.href = URL.createObjectURL(file)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Could not access your journal.'
}

export default function App({ program, mode = 'device' }: { program: Plan; mode?: StorageMode }) {
  const [entries, setEntries] = useState<Entries | null>(null)
  const [today, setToday] = useState(todayKey)
  const [page, setPage] = useState<Tab>('Today')
  const [month, setMonth] = useState(() => monthOf(today))
  const [overlay, setOverlay] = useState<Overlay>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const store = useRef<ReturnType<typeof deviceStorage> | null>(null)
  const saving = useRef(false)

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        if (mode === 'signed-out') throw new Error('Sign in to open your journal.')
        const data = mode === 'account' ? accountStorage() : deviceStorage(window.localStorage)
        const loaded = await data.read()
        if (!alive) return
        if (!loaded.schedule?.start) {
          loaded.schedule = { ...loaded.schedule, start: program.start }
          if (mode === 'device') await data.save('schedule', loaded.schedule)
        }
        if (!validSchedule(program, loaded.schedule)) throw new Error('Check your schedule. Two workouts cannot share a day.')
        if (alive) {
          store.current = data
          setEntries(loaded)
        }
      } catch (err) {
        if (alive) setError(message(err))
      }
    }
    void load()
    const updateDay = () => setToday(todayKey())
    updateDay()
    const timer = window.setInterval(updateDay, 60000)
    window.addEventListener('focus', updateDay)
    return () => {
      alive = false
      window.clearInterval(timer)
      window.removeEventListener('focus', updateDay)
    }
  }, [mode, program])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page, overlay])

  if (!entries) return <main>
    <h1>Planbing</h1>
    {error ? <div role="alert" className="card blank">
      <p>{error}</p><button className="primary" onClick={() => window.location.reload()}>Retry</button>
    </div> : <p role="status">Opening your journal…</p>}
  </main>

  const schedule = entries.schedule
  const weeks = expand(program, schedule)
  const slots = chronological(weeks.flatMap(w => w.days))
  const rehabs = rehabSchedule(weeks, program.pulleyRehab)
  const day = overlay?.date ?? today
  const practice = overlay?.daily ? undefined : slots.find(s => s.date === day)
  const rehab = rehabs.find(r => r.date === day)
  const session = overlay?.rehab ? rehab : practice
  const key = session?.id ?? day
  // Previewing a different path only updates the journal when something is logged.
  const saved = entries[key] ?? {}
  const entry = session?.objective && overlay?.free!==undefined ? {...saved,free:overlay.free} : saved
  const common = { today, slots, entries, rehabs }
  const busy = () => saving.current

  function show(view?: Overlay) {
    if (!busy()) {
      setError('')
      setOverlay(view)
    }
  }
  function go(tab: Tab) {
    if (busy()) return
    show()
    setPage(tab)
    if (tab === 'Calendar') setMonth(monthOf(today))
    window.scrollTo(0, 0)
  }
  const settings = () => show({ panel: 'settings', date: today })
  const open = (date: string, preferRehab?: boolean) => {
    if (!isDay(date)) return
    const target = slots.find(s => s.date === date)
    const showRehab = (preferRehab ?? !target) && rehabs.some(s => s.date === date)
    show({panel:target || showRehab ? 'workout' : 'note', date, rehab:showRehab})
  }
  const close = () => show(overlay?.fromWorkout ? { panel: 'workout', date: day, rehab:overlay.daily || overlay.rehab, free:overlay.free } : undefined)

  async function save(key: string, data: RecordData, after?: () => void) {
    if (!store.current || busy()) return
    setError('')
    saving.current = true
    setPending(true)
    try {
      if (key === 'schedule' && !validSchedule(program, data)) throw new Error('Check your workout dates and try again.')
      await store.current.save(key, data)
      setEntries(prev => ({ ...prev, [key]: data }))
      saving.current = false
      after?.()
    } catch (err) {
      setError('Not saved. ' + message(err))
    } finally {
      saving.current = false
      setPending(false)
    }
  }

  let content
  if (overlay?.panel === 'settings') {
    const activities = [...slots,...rehabs]
    const shifted = activities.map(s => ({ ...s, date: move(s.date, 7) }))
    content = <SettingsPage config={schedule} close={close} save={config => save('schedule', config, close)}
      pending={pending} device={mode === 'device'} exportData={() => exportJournal(entries)}
      locked={!canShift(activities, shifted, entries)} limit={Math.min(4, Math.max(1, ...weeks.map(w => w.days.length)))} />
  } else if (overlay?.panel === 'note') {
    content = <Editor key={day} date={day} entry={entry} session={session} close={close}
      pending={pending} save={data => save(key, data, close)} />
  } else if (overlay?.panel === 'workout' && session) {
    content = <Workout key={key} session={session} guides={program.guides} cycle={program.cycles[session.cycle - 1]}
      fingers={fingerStatus(rehabs,entries,day)} gym={practice?.kind==='Gym'}
      switchSession={practice && rehab ? view => show({panel:'workout',date:day,rehab:view==='rehab',free:view==='free'}) : undefined}
      dailyNote={!practice ? ()=>show({panel:'note',date:day,daily:true,fromWorkout:true}) : undefined}
      entry={entry} update={data => save(key,data)} everyCheck={id => save(key, toggle(session, entry, id))}
      back={close} note={() => show({ panel: 'note', date: day, fromWorkout: true, rehab:overlay.rehab, free:entry.free })} pending={pending} />
  } else if (page === 'Calendar') {
    content = <Calendar {...common} open={open} month={month} setMonth={setMonth}
      pending={pending} save={(config,after) => save('schedule',config,after)} />
  } else if (page === 'Journal') {
    content = <Journal {...common} open={(date,daily,rehab) => show({ panel: 'note', date, daily, rehab })} />
  } else if (page === 'Insights') {
    content = <Insights {...common} settings={settings} />
  } else {
    content = <Home {...common} open={open} goal={schedule.goal} settings={settings} calendar={() => go('Calendar')} />
  }

  return <>
    <main className={overlay ? 'detail' : page.toLowerCase()}>
      {content}
      {error && <p className="alert" role="alert">{error}</p>}
    </main>
    {!overlay && <Navigation page={page} go={go} />}
  </>
}
