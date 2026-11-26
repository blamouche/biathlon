import { CALENDAR, seasonIcs } from '@/lib/calendar'

// Generated at build time: a subscribable feed of the whole season.
export const dynamic = 'force-static'

export function GET() {
  return new Response(seasonIcs(CALENDAR), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  })
}
