# Planbing

A climbing journal with a movable calendar, illustrated exercise guides and goals for each session.

- **Drills** shows sets, reps and rest. Tap the exercise name for the movement, what to feel and where to focus. Count board sends with the + and − controls.
- **Free climb** keeps the same warm-up and gives you one wall, a style, a target effort and a stopping point. Drill progress is preserved when you switch.
- **Rehab** has a separate optional checklist and a next-morning check for each hand. The sample places it on six days each week, including gym and rest days. Rehab has its own progress count and leaves workout totals unchanged. This sample demonstrates logging and cannot assess an injury or determine when to return to climbing.

## Run locally

Use Node.js 22.18 or later and npm.

```sh
npm ci
npm run dev
```

The demo starts on the Monday of your first visit. It includes four weeks of sample sessions. Tuesdays, Thursdays and Sundays are climbing days. Fridays are gym workouts. Select any day in the calendar to open a workout or write a note. You can adjust the start week in Settings before recording workout progress.

Drag a workout to another date or use the calendar’s move control. Moving to an occupied date asks you to confirm the swap. Progress, rehab and notes attached to the workout follow it. Daily notes stay on their original date.

## Verify and build

```sh
npm test
npm run build
npm run preview
```

The build checks TypeScript and writes a static app to `dist/`. Serve it at the root of a site. The tests use Node’s built-in test runner and in-memory SQLite.

## Storage

The default build uses this browser’s local storage. Anyone with access to the same browser profile can see those entries. Clearing site data removes them. Use **Settings → Download journal** to keep a private JSON copy.

The repository contains an illustrative schedule in `src/sample.ts`. Keep personal plans, exports and credentials outside the public source and build output. A client-side bundle is visible to anyone who can load it.

## Optional account integration

The static demo runs without an account or a remote database. For a private host with sign-in, create the table in `schema.sql`, then route GET and PUT requests for `/api/journal` to `journalAPI(request, db, userId, plan)` from `src/db.ts`. Supply the user ID from the host’s verified session. The database adapter uses the D1 prepared statement interface. Mount `App` with `mode="account"` and a plan supplied by your authenticated host.

Each account has separate records for practices, rehab, daily notes and the schedule. The API validates schedule changes against the supplied plan. Each update includes the previous version so a conflicting edit returns HTTP 409. Authentication and hosting are supplied by the integrating application.
