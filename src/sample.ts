import { monday, todayKey, type Plan, type Session, type Step } from './model.ts'
import guides from './demo-guides.json' with { type: 'json' }

// An illustrative four-week block. No journal records or fixed start date are bundled.
function sampleWeek(i: number): Plan['weeks'][number] {
  const easy = i === 3
  const goal = i + 3
  const phase = easy ? 'Deload' : 'Training'

  function climb(offset: number, title: string, objective: NonNullable<Session['objective']>, first: Step, second: Step): Session {
    const warmup = 15, breakMinutes = 5, cooldown = 10
    const minutes = [first, second].reduce((sum, step) => sum + (step.minutes ?? 0), warmup + breakMinutes + cooldown)
    return {
      offset, title, kind: objective.venue, objective, effort: objective.overall + 1,
      timing: { phase, breakMinutes, cooldown }, minutes,
      groups: [{ name: 'Main work', steps: [first, second] }]
    }
  }

  const power = climb(1, easy ? 'Precision' : 'Power', {
    venue: 'Spray wall', style: 'Accurate catches', overall: easy ? 4 : 6,
    aim: 'Choose short upward problems with big holds. Use your legs to reach each target and settle before moving again.',
    finish: 'End while you can still land each hand in the center of its hold.'
  }, {
    name: 'Quiet steps', dose: easy ? '2 easy climbs' : '4 easy climbs', minutes: easy ? 10 : 15
  }, {
    name: 'Controlled catches', dose: (easy ? 3 : 5) + ' sets of 2 · Rest 3 min', minutes: easy ? 15 : 25,
    target: 'Choose a reach you can catch without swinging off.'
  })

  const capacity = climb(3, 'Capacity', {
    venue: 'Gym climbing', style: 'Easy endurance', overall: easy ? 3 : 5,
    aim: 'Climb familiar vertical lines with comfortable holds. Keep moving at a pace that lets you breathe easily.',
    finish: 'Stop when your forearms no longer relax between climbs.'
  }, {
    name: 'Vertical repeats', dose: (easy ? 2 : 4) + ' × 2 min · Rest 3 min', minutes: easy ? 10 : 20
  }, {
    name: 'Jug rests', dose: (easy ? 2 : 4) + ' × 1 min · Rest 2 min', minutes: easy ? 10 : 15
  })

  const gym: Session = {
    offset: 4, title: 'Core strength', kind: 'Gym', minutes: easy ? 20 : 30, effort: easy ? 3 : 5,
    groups: [
      { name: 'Warm-up', minutes: 5, steps: [{ name: 'Stationary bike', dose: '5 min' }] },
      { name: 'Main work', steps: [
        { name: 'Dead bugs', dose: (easy ? 2 : 3) + ' × 6 per side · Rest 1 min' },
        { name: 'Heel taps', dose: (easy ? 2 : 3) + ' × 8 per side · Rest 1 min' }
      ] }
    ]
  }

  const volume = easy ? climb(6, 'Technique', {
    venue: 'Gym climbing', style: 'Foot placement', overall: 3,
    aim: 'Choose easy vertical climbs with large footholds. Watch each foot until it settles.',
    finish: 'Finish feeling fresh enough to repeat every move.'
  }, {
    name: 'Quiet steps', dose: '3 easy climbs', minutes: 10
  }, {
    name: 'Vertical repeats', dose: '2 × 2 min · Rest 3 min', minutes: 10
  }) : climb(6, 'Volume', {
    venue: 'MoonBoard', style: 'V4 volume', overall: 6,
    aim: 'Choose familiar V4s on comfortable holds. Count different problems and rest between clean sends.',
    finish: 'Move on after two misses. Finish when your catches lose precision.'
  }, {
    name: 'Link rehearsal', dose: '4 easy sequences · Rest 2 min', minutes: 15
  }, {
    name: 'MoonBoard V4s', dose: goal + ' V4 sends · Rest 3–4 min', minutes: 30,
    sendGoal: goal, target: 'Pick a grade you can repeat comfortably. Stop if your fingers hurt.'
  })

  return {
    cycle: 1, title: easy ? 'Easy movement' : 'Repeatable climbing',
    gate: easy ? 'Keep every climb comfortable.' : 'Finish while your movement is still controlled.',
    days: [power, capacity, gym, volume]
  }
}

export function sample(start = monday(todayKey())): Plan {
  return {
    start, guides,
    cycles: [{
      name: 'Movement', about: 'Practice accurate catches and steady climbing.',
      advance: 'Adjust the grade and volume for your experience.'
    }],
    climbingWarmup: {
      name: 'Warm-up', minutes: 15, steps: [
        { name: 'Stationary bike', dose: '5 min' },
        { name: 'Wall slides', dose: '2 × 8 reps' },
        { name: 'Quiet steps', dose: '2 easy climbs' }
      ]
    },
    pulleyRehab: {
      name: 'Finger mobility', minutes: 5, steps: [
        { name: 'Tendon glides', dose: 'Comfortable range only' },
        { name: 'Pen rolls', dose: 'Light pen · No squeezing' }
      ]
    },
    weeks: Array.from({ length: 4 }, (_, i) => sampleWeek(i))
  }
}
