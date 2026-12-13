import { isValid, type Entries, type RecordData } from './model.ts'

const prefix = 'planbing.v1:'
interface StoragePort {
  read(): Promise<Entries>
  save(id: string, data: RecordData): Promise<void>
}

function assertEntry(id: string, value: unknown): asserts value is RecordData {
  if (!isValid(id, value)) throw new Error('An entry is invalid. Your saved data was left untouched.')
}

/** Separate keys keep a change to one day from overwriting other sessions. */
export function deviceStorage(storage: Storage): StoragePort {
  const seen = new Map<string, string>()
  return {
    async read() {
      const entries: Entries = {}
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i)
        if (!key?.startsWith(prefix)) continue
        const raw = storage.getItem(key)
        if (raw === null) continue
        const id = key.slice(prefix.length)
        const data = JSON.parse(raw)
        assertEntry(id, data)
        entries[id] = data
        seen.set(id, raw)
      }
      return entries
    },
    async save(id, data) {
      assertEntry(id, data)
      const raw = JSON.stringify(data)
      const previous = storage.getItem(prefix + id)
      if (previous !== (seen.get(id) ?? null) && previous !== raw) {
        throw new Error('This entry changed in another tab. Reload to see the latest version.')
      }
      storage.setItem(prefix + id, raw)
      seen.set(id, raw)
    }
  }
}

/** Only used when a host explicitly selects account mode with an authenticated API. */
export function accountStorage(): StoragePort {
  const versions = new Map<string, number>()
  return {
    async read() {
      const res = await fetch('/api/journal', { cache: 'no-store' })
      if (!res.ok) throw new Error('Could not load your journal. Sign in again and retry.')
      const entries: Entries = {}
      const rows: unknown = await res.json()
      if (!Array.isArray(rows)) throw new Error('Could not read journal records.')
      for (const { id, data, version } of rows) {
        if (typeof id !== 'string' || !Number.isSafeInteger(version) || version < 1) {
          throw new Error('Unexpected journal record.')
        }
        assertEntry(id, data)
        entries[id] = data
        versions.set(id, version)
      }
      return entries
    },
    async save(id, data) {
      assertEntry(id, data)
      const res = await fetch('/api/journal', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Planbing': '1' },
        body: JSON.stringify({ id, data, version: versions.get(id) ?? 0 })
      })
      if (res.status === 409) throw new Error('Changed on another device. Reload before editing again.')
      if (!res.ok) throw new Error('Could not save. Please check your connection and retry.')
      const result = await res.json()
      if (!result || typeof result !== 'object' || !('version' in result) ||
        typeof result.version !== 'number' || !Number.isSafeInteger(result.version) || result.version < 1) {
        throw new Error('Could not confirm your changes. Reload and check the entry.')
      }
      versions.set(id, result.version)
    }
  }
}
