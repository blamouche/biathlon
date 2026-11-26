import CalendarView from '@/components/CalendarView'
import { CALENDAR } from '@/lib/calendar'
import packageJson from '@/package.json'

export default function Home() {
  return <CalendarView calendar={CALENDAR} version={packageJson.version} />
}
