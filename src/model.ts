export type Step = {
  name: string; dose: string; cue?: string; minutes?: number; pace?: string; target?: string; sendGoal?: number
}
export type Guide = {
  figure: string; start: string; finish: string; how: string; feel: string; focus: string;
}
export type Group = { name: string; steps: Step[]; minutes?: number }
export type Session = {
  offset: number; title: string; kind: string; minutes: number; effort: number; groups: Group[];
  objective?: { venue: string; style: string; overall: number; aim: string; finish: string }
  timing?: { phase: string; breakMinutes: number; cooldown: number }
}
export type Plan = {
  climbingWarmup: Group
  pulleyRehab: Group & {minutes: number}
  guides: Record<string,Guide>
  start: string; cycles: {name: string; about: string; advance: string}[];
  weeks: { title: string; cycle: number; gate: string; days: Session[] }[]
}
export type Slot = Session & { id: string; original: string; date: string; week: number; cycle: number; focus: string; gate: string; rehab?: Slot }
export const fingerStates = ['Normal','Sensitive','Sore'] as const
type FingerState = typeof fingerStates[number]
export type Entry = {
  checked?: string[]; note?: string; ready?: string; minutes?: number; effort?: number; sends?: number;
  free?: boolean; overall?: number
  leftA2?: FingerState; rightA2?: FingerState;
  status?: string; after?: string; during?: string; pump?: number; recovery?: number; finish?: number;
}
export type Schedule = { start?: string; waits?: number[]; goal?: number; moves?: Record<string,string> }
export type RecordData = Entry & Schedule
export type Entries = Record<string, RecordData>
export type StorageMode = "account" | "device" | "signed-out";
export const pad = (n:number) => String(n).padStart(2,"0");
export const keyOf = (d:Date) => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join("-");
export const dateOf = (s:string) => new Date(s+"T12:00:00");
export const todayKey = () => keyOf(new Date());
export function isDay(s:string) {
  return /^20\d\d-\d\d-\d\d$/.test(s) && keyOf(dateOf(s))===s;
}
export function move(s:string,n:number) {
  const d=dateOf(s);d.setDate(d.getDate()+n);return keyOf(d);
}
export function monday(s:string) {return move(s,-((dateOf(s).getDay()+6)%7))}
export function fmt(s:string,opts:Intl.DateTimeFormatOptions={month:"short",day:"numeric"}) {
  return dateOf(s).toLocaleDateString("en-US",opts);
}
export const monthOf=(s:string)=>s.slice(0,7)+"-01";
export const addMonth=(s:string,n:number)=>{ const d=dateOf(monthOf(s)); d.setMonth(d.getMonth()+n); return keyOf(d) };
// The week and the default weekday identify a practice even when its date changes.
// Date keys remain available for independent notes on rest days.
export const isPractice = (id:string) => /^w(?:[1-9]|1[0-9]|2[0-4])\.[0-6]$/.test(id)
// IDs retain the original weekday even when a practice changes dates.
export const isRehab = (id:string) => /^w(?:[1-9]|1[0-9]|2[0-4])\.[0-6]\.rehab$/.test(id)
export const sessionsWithRehab = (slots:Slot[]) => slots.flatMap(s => s.rehab ? [s,s.rehab] : [s])
export const morningCheck = (slots:Slot[], today:string) => slots.find(s=>s.date===move(today,-1))?.rehab

// A normal reading for one hand must not hide symptoms in the other.
export function fingerStatus(slots:Slot[], entries:Entries, through:string) {
  const recent = chronological(slots).reverse()
    .filter(s=>(s.kind==='Rehab' || s.rehab) && s.date<=through)
    .map(s=>entries[s.rehab?.id ?? s.id])
  const left = recent.find(e=>e?.leftA2)?.leftA2
  const right = recent.find(e=>e?.rightA2)?.rightA2
  const sore = (state?:FingerState) => state==='Sensitive' || state==='Sore'
  if(sore(left) && sore(right)) return 'Both hands'
  if(sore(left)) return 'Left hand'
  if(sore(right)) return 'Right hand'
  return left && right ? 'Normal' : 'Unknown'
}
export function expand(plan:Plan, config:Schedule) {
  let start = config.start || plan.start
  return plan.weeks.map(({cycle,title,gate,days},i) => {
    start = move(start, (i === 0 ? 0 : 7) + 7*(config.waits?.[i] || 0))
    const first = start
    const week = i + 1
    const sessions:Slot[] = days.filter(s => s.minutes > 0).map(s => {
      const id = 'w' + week + '.' + s.offset
      const original = move(first, s.offset)
      const date = config.moves?.[id] ?? original
      // Keep one warm-up definition across the entire climbing plan. A gym
      // workout stays gym-only even when dragged onto a climbing day.
      const groups = s.kind === 'Gym' ? s.groups : [plan.climbingWarmup,...s.groups]
      const position = {original, date, week, cycle, focus:title, gate, offset:s.offset}
      // Preserve the original three climbing-linked journal IDs.
      const rehab = s.kind === 'Gym' ? undefined : {
        ...position, id:id+'.rehab', kind:'Rehab', title:'Pulley rehab',
        minutes:plan.pulleyRehab.minutes, groups:[plan.pulleyRehab], effort:0
      }
      return {...s, ...position, groups, id, rehab}
    })
    return {first, title, gate, cycle, week, days:sessions}
  })
}

// Keep rehab separate from workout totals and the list of draggable practices.
// A moved climb takes its own rehab with it. A displaced standalone routine
// fills the vacated date instead of producing two checklists on the same day.
export function rehabSchedule(weeks: ReturnType<typeof expand>, routine: Plan['pulleyRehab']) {
  const records = weeks.flatMap(w => w.days.flatMap(s => s.rehab ? [s.rehab] : []))
  const climbs = new Set(records.map(r => r.date))
  const available = new Set<string>()
  for (const w of weeks) {
    const dates = Array.from({length:7}, (_,i) => move(w.first,i))
    // Saturday is normally off. When climbing there, leave a vacated
    // climbing day free instead. Even a full week has just six routines.
    const off = [5,1,3,6,2,0,4].find(i => !climbs.has(dates[i])) ?? 5
    dates.forEach((date,i) => { if (i !== off) available.add(date) })
    for (const offset of [0,2,4]) {
      const date = dates[offset]
      records.push({
        id:'w'+w.week+'.'+offset+'.rehab', original:date, date, offset, week:w.week,
        cycle:w.cycle, focus:w.title, gate:w.gate, kind:'Rehab', title:'Pulley rehab',
        minutes:routine.minutes, groups:[routine], effort:0
      })
    }
  }
  // Reserve climbing-linked entries first. If a practice moves outside the
  // plan, its rehab remains in the plan instead of leaving a five-day week.
  const assigned:Slot[] = []
  const displaced:Slot[] = []
  for (const r of records) {
    if (available.delete(r.date)) assigned.push(r)
    else displaced.push(r)
  }
  const remaining:Slot[] = []
  for (const r of displaced) {
    const date = available.has(r.original) ? r.original
      : [...available].find(d=>monday(d)===monday(r.original))
    if (date) {
      available.delete(date)
      assigned.push({...r,date})
    } else remaining.push(r)
  }
  // Cross-week exchanges pair the remaining dates and records in order.
  const gaps = [...available]
  remaining.forEach((r,i)=>assigned.push({...r,date:gaps[i]}))
  return chronological(assigned)
}

export function plannedTime(minutes:number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!hours) return minutes + ' min'
  return hours + ' hr' + (rest ? ' ' + rest + ' min' : '')
}

type TimeBlock = { name: string; start: number; minutes: number; recovery: boolean }
// Exercise blocks already include their own set rests. Only add the breaks
// between drills here, so the elapsed clock matches the planned session.
export function sessionTimeline(session:Slot, free=false) {
  const blocks:TimeBlock[] = []
  const {timing,groups} = session
  if (!timing) return blocks
  let start = 0
  function add(name:string, minutes:number, recovery=false) {
    blocks.push({name, start, minutes, recovery})
    start += minutes
  }
  const [warmup,main] = groups
  add(warmup.name, warmup.minutes!)
  if (free && session.objective) {
    add('Free climb with rests',session.minutes-start-timing.cooldown)
  } else main.steps.forEach((step,i) => {
    if (i > 0) add('Rest', timing.breakMinutes, true)
    add(step.name, step.minutes!)
  })
  add('Cooldown', timing.cooldown, true)
  return blocks
}

export function chronological(slots:Slot[]) {
  return [...slots].sort((a,b) => a.date.localeCompare(b.date))
}

export function validSchedule(plan:Plan, config:Schedule) {
  if (!isValid('schedule',config)) return false
  const slots = expand(plan,config).flatMap(w => w.days)
  const known = new Set(slots.map(s => s.id))
  return known.size === slots.length &&
    Object.keys(config.moves ?? {}).every(id => known.has(id)) &&
    new Set(slots.map(s => s.date)).size === slots.length
}

// A move, or a confirmed exchange, is one versioned schedule write.
// Exercise records never need to be copied or deleted.
export function reschedule(config:Schedule, slots:Slot[], id:string, target:string, swap=false):Schedule {
  const source = slots.find(s => s.id === id)
  if (!source || !isDay(target)) throw new Error('Choose a practice and a valid day.')
  if (source.date === target) return config
  const other = slots.find(s => s.date === target)
  if (other && !swap) throw new Error('This day already has a workout.')
  const moves = {...config.moves}
  function place(s:Slot, date:string) {
    if (s.original === date) delete moves[s.id]
    else moves[s.id] = date
  }
  place(source, target)
  if (other) place(other, source.date)
  const updated = {...config, moves}
  if (!Object.keys(moves).length) Reflect.deleteProperty(updated, 'moves')
  return updated
}

// Moving the start of the full plan keeps any individual date adjustments.
export function changeStart(config:Schedule, start:string):Schedule {
  if (!config.start || !config.moves || config.start === start) return {...config,start}
  const delta = (Date.parse(start) - Date.parse(config.start)) / 86400000
  const moves = Object.fromEntries(Object.entries(config.moves).map(([id,d]) => [id,move(d,delta)]))
  return {...config,start,moves}
}
// The two paths share warm-up checks. The free climb has its own check
// so switching views never overwrites a drill or credits an unattempted set.
export const freeId = '2.0'
export function ids(s:Session,e:Entry={}) {
  if(s.objective && e.free) return [...s.groups[0].steps.map((_,j)=>'0.'+j),freeId]
  return s.groups.flatMap((g,i)=>g.steps.map((_,j)=>i+"."+j))
}
export const count=(s:Session,e:Entry={})=>ids(s,e).length
export const doneCount=(s:Session,e:Entry={})=>ids(s,e).filter(id=>e.checked?.includes(id)).length
export const complete=(s:Session,e:Entry={})=>count(s,e)>0 && doneCount(s,e)===count(s,e) && !["Stopped","Skipped","Shortened"].includes(e.status||"")
export function toggle(s:Session,entry:Entry,id:string):Entry {
  const checked=new Set(entry.checked || []);
  if(!ids(s,entry).includes(id)) return entry
  if (checked.has(id)) checked.delete(id); else checked.add(id);
  const updated={...entry,checked:Array.from(checked)};
  if(doneCount(s,updated)===count(s,updated)||updated.status==="Skipped") delete updated.status;
  return updated;
}
export function updateSends(s:Session, entry:Entry, change:1|-1):Entry {
  const item = s.groups.flatMap((g,i) => g.steps.map((step,j) => ({id:i+'.'+j, goal:step.sendGoal}))).find(x => x.goal)
  if (!item?.goal) return entry
  const previous = entry.sends ?? 0
  const sends = Math.max(0,Math.min(item.goal,previous+change))
  if (sends === previous) return entry
  const result = {...entry, sends}
  const checked = entry.checked?.includes(item.id) ?? false
  // A hand-checked drill can still be completed early. Only flip the box
  // when the tally crosses the send target in either direction.
  if ((sends === item.goal && !checked) || (previous === item.goal && checked))
    return toggle(s,result,item.id)
  return result
}
export function streak(slots:Slot[],entries:Entries,today:string,goal=1){
  const results=new Map<string,number>();
  for(const s of slots) if(s.date<=today && complete(s,entries[s.id])){
    const key=monday(s.date);results.set(key,1+(results.get(key)??0));
  }
  let current=monday(today), n=0;
  const thisWeek=results.get(current)||0;
  if(thisWeek<goal) current=move(current,-7);
  while((results.get(current)||0)>=goal){n++; current=move(current,-7)}
  return {n,thisWeek};
}
export function summarize(slots:Slot[],entries:Entries) {
  const groups=new Map<string,{month:string, planned:number, done:number}>();
  let total=0, minutes=0;
  for(const s of slots){
    const month=monthOf(s.date), data=groups.get(month) || {month,planned:0,done:0};
    data.planned++;
    if(complete(s,entries[s.id])){data.done++; total++}
    minutes+=entries[s.id]?.minutes||0;
    groups.set(month,data);
  }
  const notes=Object.keys(entries).filter(k=>(isDay(k)||isPractice(k)||isRehab(k))&&entries[k].note?.trim()).sort().reverse();
  return {months:[...groups.values()],total,minutes,notes};
}
export function canShift(original:Slot[], changed:Slot[], entries:Entries) {
  return original.every((slot,i)=>{
    if(slot.date===changed[i]?.date)return true;
    return sessionsWithRehab([slot]).every(({id}) =>
      Object.entries(entries[id]||{}).every(([k,v])=>k==="note" || k==="free" || v==null || v==="" || (Array.isArray(v)&&!v.length)));
  });
}
export function isValid(key:string, data:unknown):data is RecordData{
  if(!data||typeof data!=="object"||Array.isArray(data))return false;
  const pairs=Object.entries(data);
  if(key==="schedule")return pairs.every(([k,v])=>{
    if(k==="moves") {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return false
      const items=Object.entries(v)
      return items.length <= 168 && new Set(Object.values(v)).size === items.length &&
        items.every(([id,date]) => isPractice(id) && typeof date === 'string' && isDay(date))
    }
    if(k==="start") return typeof v==="string" && isDay(v) && monday(v)===v && v<"2090";
    if(k==="goal")return Number.isInteger(v)&&v>=1&&v<=4;
    return k==="waits" && Array.isArray(v) && v.length<=24 && v.every(n=>Number.isInteger(n)&&n>=0&&n<=12);
  });
  if(!isDay(key) && !isPractice(key) && !isRehab(key))return false;
  return pairs.every(([k,v])=>{
    if(k==="note")return typeof v==="string"&&v.length<=5000;
    if(k==="checked")return Array.isArray(v)&&v.length<=128&&new Set(v).size===v.length&&v.every(x=>typeof x==="string"&&/^\d{1,2}\.\d{1,2}$/.test(x));
    if(k==="minutes")return Number.isInteger(v)&&v>=0&&v<=1440;
    if(k==="free")return isPractice(key)&&typeof v==="boolean"
    if(k==="overall")return isPractice(key)&&Number.isInteger(v)&&v>=0&&v<=10
    if(k==="sends")return isPractice(key)&&Number.isInteger(v)&&v>=0&&v<=30;
    if(k==="leftA2" || k==="rightA2")return isRehab(key)&&fingerStates.some(state=>state===v)
    if(["effort","pump","recovery","finish"].includes(k))return Number.isInteger(v)&&v>=0&&v<=10;
    if(k==="ready")return ["Great","OK","Bad"].includes(v);
    if(k==="during")return ["Clear","Pain"].includes(v);
    if(k==="after")return ["Better","Same","Worse"].includes(v);
    if(k==="status")return ["Shortened","Skipped","Stopped"].includes(v);
    return false;
  });
}
