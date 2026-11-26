// Updates data/calendar.json from the public IBU calendar page on biathlonworld.com.
// The IBU sport API now requires authentication, but the public calendar page embeds
// the season's stages and the races of the current stage in its server-rendered data.
// Race programmes are only published around each stage, so races are accumulated:
// races already in data/calendar.json are kept, and fresh ones are added or updated.
//
// Usage: npm run fetch-calendar [-- seasonId]
// Run daily by .github/workflows/update-calendar.yml, which commits any change.

import { writeFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const SEASON_ID = process.argv[2] || '2627'
const BASE = 'https://www.biathlonworld.com/calendar'
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'calendar.json')

async function pageProps(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (biathlon-calendar static build)', Accept: 'text/html' },
  })
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`)
  const html = await res.text()
  const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/)
  if (!m) throw new Error(`${url} -> no embedded data`)
  return JSON.parse(m[1]).props.pageProps
}

async function readExisting() {
  try {
    return JSON.parse(await readFile(OUT, 'utf8'))
  } catch {
    return null
  }
}

async function main() {
  const existing = await readExisting()
  const known = new Map()
  if (existing?.seasonId === SEASON_ID) {
    for (const ev of existing.events) for (const r of ev.races) known.set(r.raceId, r)
  }

  const seasonLabel = `20${SEASON_ID.slice(0, 2)}-20${SEASON_ID.slice(2)}`
  const root = await pageProps(`${BASE}?CupLevel=1&SeasonId=${SEASON_ID}`)
  const events = root.eventInitialState?.events ?? []
  if (events.length === 0) throw new Error('no events found')

  // The page lists the races of the current stage, whatever EventId is requested.
  for (const c of root.competitionsInitialState ?? []) {
    known.set(c.RaceId, {
      raceId: c.RaceId,
      description: c.ShortDescription || c.Description,
      startTime: c.StartTime,
      discipline: c.DisciplineId,
      category: c.catId,
      venue: c.Location,
    })
  }

  const out = []
  for (const ev of events) {
    out.push({
      eventId: ev.EventId,
      name: ev.Description,
      location: ev.ShortDescription,
      nat: ev.Nat,
      country: ev.NatLong,
      startDate: ev.StartDate,
      firstRaceDate: ev.FirstCompetitionDate ?? null,
      endDate: ev.EndDate,
      races: [...known.values()]
        .filter((r) => r.raceId.startsWith(ev.EventId))
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    })
  }

  const data = { seasonId: SEASON_ID, seasonLabel, events: out }
  if (existing && JSON.stringify({ ...existing, updatedAt: undefined }) === JSON.stringify(data)) {
    console.log('[calendar] no change')
    return
  }
  data.updatedAt = new Date().toISOString()
  await writeFile(OUT, JSON.stringify(data, null, 2) + '\n')
  const nRaces = out.reduce((n, e) => n + e.races.length, 0)
  console.log(`[calendar] ${out.length} events, ${nRaces} races -> data/calendar.json`)
}

main().catch(async (err) => {
  console.error(`[calendar] fetch failed: ${err.message}`)
  try {
    await readFile(OUT)
    console.error('[calendar] keeping existing data/calendar.json')
  } catch {
    process.exitCode = 1
  }
})
