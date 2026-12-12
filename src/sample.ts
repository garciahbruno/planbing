import { monday, todayKey, type Plan, type Session } from './model.ts'

const footwork = {
  title: 'Footwork drills', kind: 'Technique', minutes: 55, effort: 4,
  groups: [
    {
      name: 'Warm-up', steps: [
        { name: 'Easy traversing', dose: '5 min' },
        { name: 'Shoulder circles', dose: '2 sets · 10 reps' },
        { name: 'Easy boulders', dose: '3 climbs' }
      ]
    },
    {
      name: 'Main set', steps: [
        { name: 'Silent feet', dose: '4 climbs · Place each foot quietly' },
        { name: 'Hover drill', dose: '3 climbs · Pause before each step' },
        { name: 'Downclimbing', dose: '3 easy climbs' }
      ]
    },
    {
      name: 'Cool-down', steps: [
        { name: 'Easy movement', dose: '5 min' }
      ]
    }
  ]
}
const strength = {
  title: 'Core & stability', kind: 'Strength', minutes: 35, effort: 5,
  groups: [
    { name: 'Warm-up', steps: [{ name: 'Easy walk', dose: '5 min' }, { name: 'Arm circles', dose: '10 each way' }] },
    { name: 'Main set', steps: [{ name: 'Dead bugs', dose: '3 sets · 8 per side' }, { name: 'Bird dogs', dose: '3 sets · 6 per side' }, { name: 'Side planks', dose: '2 sets · 20 sec per side' }] },
    { name: 'Cool-down', steps: [{ name: 'Gentle mobility', dose: '5 min' }] }
  ]
}
const flow = {
  title: 'Movement & flow', kind: 'Technique', minutes: 45, effort: 4,
  groups: [
    { name: 'Warm-up', steps: [{ name: 'Easy traversing', dose: '5 min' }, { name: 'Easy boulders', dose: '3 climbs' }] },
    { name: 'Main set', steps: [{ name: 'Route reading', dose: 'Preview 3 climbs' }, { name: 'Smooth repeats', dose: 'Climb each twice' }, { name: 'Quiet feet', dose: '3 easy climbs' }] },
    { name: 'Cool-down', steps: [{ name: 'Easy movement', dose: '5 min' }] }
  ]
}

export function sample(start = monday(todayKey())): Plan {
  return {
    start,
    cycles: [{ name: 'Movement', about: 'Practice foot placement and balance.', advance: 'Adjust each session to suit you.' }],
    weeks: Array.from({ length: 4 }, (_, i) => {
      const sessions = [strength, flow, footwork]
      const days: Session[] = [0, 2, 5].map((offset, j) => ({ ...sessions[(j + i) % sessions.length], offset }))
      return { cycle: 0, title: 'Movement practice', gate: '', days }
    })
  }
}
