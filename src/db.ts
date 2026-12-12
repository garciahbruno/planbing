import { isValid } from "./model.ts"
export type Database = {
  prepare(sql: string): {
    bind(...args: (string | number)[]): {
      all(): Promise<{ results: unknown[] }>; first(): Promise<unknown>
    }
  }
}
const reply = (data: unknown, status = 200) => Response.json(data, {
  status, headers: {
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"
  }
})
export async function journalAPI(req: Request, db: Database | undefined, user: string | undefined) {
  if (!user) return reply({ error: "Sign in again to continue." }, 401)
  if (!db) return reply({ error: "Storage unavailable." }, 503)
  try {
    if (req.method === "GET") {
      const { results } = await db.prepare("SELECT record_key AS id, data, version FROM training_records WHERE account = ?").bind(user).all()
      return reply(results.map(row => {
        const r = row as { id: string; data: string; version: number }
        return { ...r, data: JSON.parse(r.data) }
      }))
    }
    if (req.method !== "PUT") return reply({ error: "Unsupported method." }, 405)
    if (req.headers.get("x-planbing") !== "1" || !req.headers.get("content-type")?.startsWith("application/json")
      || req.headers.get("sec-fetch-site") === "cross-site") return reply({ error: "Invalid request." }, 403)
    const limit = 32768
    if (!req.body || Number(req.headers.get("content-length") || 0) > limit) return reply({ error: "Request too large." }, 413)
    const reader = req.body.getReader(), decoder = new TextDecoder()
    let text = "", bytes = 0
    while (true) {
      const { done, value } = await reader.read(); if (done) break
      bytes += value.byteLength
      if (bytes > limit) { await reader.cancel(); return reply({ error: "Request too large." }, 413) }
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
    let input
    try { input = JSON.parse(text) } catch { return reply({ error: "Invalid data." }, 400) }
    const { id, data, version } = input || {}
    if (typeof id !== "string" || !Number.isSafeInteger(version) || version < 0 || !isValid(id, data)) return reply({ error: "Invalid data." }, 400)
    const encoded = JSON.stringify(data), time = Date.now()
    // Compare and swap per day. Keep empty records as versioned tombstones.
    const row = version === 0
      ? await db.prepare("INSERT INTO training_records(account,record_key,data,version,modified) VALUES(?,?,?,1,?) ON CONFLICT(account,record_key) DO NOTHING RETURNING version").bind(user, id, encoded, time).first()
      : await db.prepare("UPDATE training_records SET data=?, version=version+1, modified=? WHERE account=? AND record_key=? AND version=? RETURNING version").bind(encoded, time, user, id, version).first()
    if (row) return reply(row)
    const latest = await db.prepare("SELECT version,data FROM training_records WHERE account=? AND record_key=?").bind(user, id).first() as { version: number; data: string } | null
    if (latest?.data === encoded) return reply({ version: latest.version })
    return reply({ error: "Changed on another device.", version: latest?.version || 0 }, 409)
  } catch { return reply({ error: "Storage unavailable." }, 503) }
}
