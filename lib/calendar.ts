import calendar from '@/data/calendar.json'

export type Race = {
  raceId: string
  description: string
  startTime: string
  discipline: string
  category: string
  venue: string
}

export type Stage = {
  eventId: string
  name: string
  location: string
  nat: string
  country: string
  startDate: string
  firstRaceDate: string | null
  endDate: string
  races: Race[]
}

export type Calendar = {
  seasonId: string
  seasonLabel: string
  updatedAt?: string
  events: Stage[]
}

export const CALENDAR = calendar as Calendar

const IBU = 'https://www.biathlonworld.com'

export const links = {
  startList: (raceId: string) => `${IBU}/startlist/${raceId}`,
  live: () => `${IBU}/watchlive`,
  results: (raceId: string) => `${IBU}/results/${raceId}`,
  stage: (seasonId: string, eventId: string) =>
    `${IBU}/calendar?CupLevel=1&SeasonId=${seasonId}&EventId=${eventId}`,
}

// Approximate race length (start of first athlete to finish of the last one), in minutes.
const DURATION: Record<string, number> = { IN: 100, SP: 80, PU: 45, MS: 45, RL: 90, SR: 45 }

export function raceEnd(race: Race): Date {
  const minutes = DURATION[race.discipline] ?? 60
  return new Date(new Date(race.startTime).getTime() + minutes * 60_000)
}

export type RaceStatus = 'upcoming' | 'live' | 'finished'

export function raceStatus(race: Race, now: Date): RaceStatus {
  if (now < new Date(race.startTime)) return 'upcoming'
  // Keep the race "live" a little after its expected end.
  if (now.getTime() < raceEnd(race).getTime() + 30 * 60_000) return 'live'
  return 'finished'
}

/** First day of racing (the IBU stage start date includes training days). */
export function stageStart(stage: Stage): Date {
  return new Date(stage.firstRaceDate ?? stage.startDate)
}

// ---------- Agenda export ----------

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const icsDay = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '')
const icsText = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')

function raceSummary(race: Race, stage: Stage) {
  return `Biathlon – ${race.description} (${stage.location})`
}

function raceDetails(race: Race) {
  return [
    `Start list: ${links.startList(race.raceId)}`,
    `Live: ${links.live()}`,
    `Results: ${links.results(race.raceId)}`,
  ].join('\n')
}

function raceVevent(race: Race, stage: Stage, stamp: string) {
  return [
    'BEGIN:VEVENT',
    `UID:${race.raceId}@biathlon-calendar`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsDate(new Date(race.startTime))}`,
    `DTEND:${icsDate(raceEnd(race))}`,
    `SUMMARY:${icsText(raceSummary(race, stage))}`,
    `LOCATION:${icsText(`${race.venue}, ${stage.country}`)}`,
    `DESCRIPTION:${icsText(raceDetails(race))}`,
    `URL:${links.results(race.raceId)}`,
    'END:VEVENT',
  ]
}

/** All-day event covering a stage whose race programme is not published yet. */
function stageVevent(stage: Stage, seasonId: string, stamp: string) {
  const end = new Date(stage.endDate)
  end.setUTCDate(end.getUTCDate() + 1) // DTEND is exclusive for all-day events
  return [
    'BEGIN:VEVENT',
    `UID:${stage.eventId}@biathlon-calendar`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${icsDay(stageStart(stage))}`,
    `DTEND;VALUE=DATE:${icsDay(end)}`,
    `SUMMARY:${icsText(`Biathlon – ${stage.name} ${stage.location}`)}`,
    `LOCATION:${icsText(`${stage.location}, ${stage.country}`)}`,
    `URL:${links.stage(seasonId, stage.eventId)}`,
    'END:VEVENT',
  ]
}

function wrap(lines: string[], name?: string) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Biathlon World Cup Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...(name ? [`X-WR-CALNAME:${icsText(name)}`] : []),
    ...lines,
    'END:VCALENDAR',
  ].join('\r\n') + '\r\n'
}

// Stable timestamp so server and client render the same agenda links.
const STAMP = icsDate(new Date(CALENDAR.updatedAt ?? '2026-01-01T00:00:00Z'))

export function raceIcs(race: Race, stage: Stage) {
  return wrap(raceVevent(race, stage, STAMP))
}

export function stageIcs(stage: Stage, seasonId: string) {
  return wrap(stageVevent(stage, seasonId, STAMP))
}

/** Whole season: every known race, plus an all-day event for stages without a programme yet. */
export function seasonIcs(cal: Calendar) {
  const lines = cal.events.flatMap((stage) =>
    stage.races.length > 0
      ? stage.races.flatMap((race) => raceVevent(race, stage, STAMP))
      : stageVevent(stage, cal.seasonId, STAMP),
  )
  return wrap(lines, `Biathlon World Cup ${cal.seasonLabel}`)
}

export const icsHref = (ics: string) => `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`

export function googleCalendarUrl(race: Race, stage: Stage) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: raceSummary(race, stage),
    dates: `${icsDate(new Date(race.startTime))}/${icsDate(raceEnd(race))}`,
    details: raceDetails(race),
    location: `${race.venue}, ${stage.country}`,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}
