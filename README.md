# Planbing

A climbing journal with daily checklists, a training calendar and weekly goals. Open a session, check off exercises at your own pace and come back to the same spot. Session notes, time and effort are optional.

![Planbing home screen and exercise checklist with sample progress](docs/Planbing-mobile.jpg)

## Run locally

Use Node.js 22.18 or later and npm.

```sh
npm ci
npm run dev
```

The demo starts on the Monday of your first visit. It includes four weeks of sample sessions on Mondays, Wednesdays and Saturdays. Select any day in the calendar to open a workout or write a note. You can adjust the start week in Settings before recording workout progress.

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

The static demo runs without an account or a remote database. For a private host with sign-in, create the table in `schema.sql`, then route GET and PUT requests for `/api/journal` to `journalAPI(request, db, userId)` from `src/db.ts`. Supply the user ID from the host’s verified session. The database adapter uses the D1 prepared statement interface. Mount `App` with `mode="account"` and a plan supplied by your authenticated host.

Records are scoped to an account and a date, with a separate schedule record. Each update includes the previous version so a conflicting edit returns HTTP 409. Authentication and hosting are supplied by the integrating application.
