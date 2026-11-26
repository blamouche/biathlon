'use client'

import { useEffect, useMemo, useState } from 'react'
import Script from 'next/script'
import {
  type Calendar,
  type Race,
  type Stage,
  googleCalendarUrl,
  icsHref,
  links,
  raceIcs,
  raceStatus,
  seasonIcs,
  stageIcs,
  stageStart,
} from '@/lib/calendar'

type Lang = 'fr' | 'en'

const T = {
  fr: {
    title: 'Calendrier de la Coupe du Monde',
    season: 'Saison',
    subscribe: "S'abonner au calendrier",
    subscribeHint: 'Se met à jour tout seul quand de nouvelles courses sont publiées',
    downloadSeason: 'Télécharger la saison (.ics)',
    nextRace: 'Prochaine course',
    liveNow: 'En direct',
    upcoming: 'À venir',
    ongoing: 'En cours',
    finished: 'Terminée',
    startList: 'Start list',
    live: 'Live',
    results: 'Résultats',
    addToAgenda: 'Ajouter à l’agenda',
    google: 'Google',
    ics: 'Apple / Outlook',
    noProgramme: 'Le programme détaillé est publié par l’IBU à l’approche de l’étape.',
    addStage: 'Ajouter l’étape à l’agenda',
    seeOnIbu: 'Voir sur biathlonworld.com',
    timesIn: 'Heures affichées dans votre fuseau',
    updated: 'Données mises à jour le',
    seasonOver: 'La saison est terminée',
    seasonOverText:
      'Inscris-toi pour recevoir l’annonce de la reprise, les dates clés et nos résumés dès que la nouvelle saison démarre.',
    source: 'Source : calendrier officiel IBU (biathlonworld.com)',
    men: 'Hommes',
    women: 'Femmes',
    mixed: 'Mixte',
  },
  en: {
    title: 'World Cup Calendar',
    season: 'Season',
    subscribe: 'Subscribe to the calendar',
    subscribeHint: 'Updates itself when new races are published',
    downloadSeason: 'Download the season (.ics)',
    nextRace: 'Next race',
    liveNow: 'Live now',
    upcoming: 'Upcoming',
    ongoing: 'Ongoing',
    finished: 'Finished',
    startList: 'Start list',
    live: 'Live',
    results: 'Results',
    addToAgenda: 'Add to calendar',
    google: 'Google',
    ics: 'Apple / Outlook',
    noProgramme: 'The IBU publishes the detailed programme shortly before the stage.',
    addStage: 'Add the stage to your calendar',
    seeOnIbu: 'See on biathlonworld.com',
    timesIn: 'Times shown in your time zone',
    updated: 'Data updated on',
    seasonOver: 'The season is over',
    seasonOverText:
      'Sign up to hear when racing resumes, get the key dates and our recaps as soon as the new season starts.',
    source: 'Source: official IBU calendar (biathlonworld.com)',
    men: 'Men',
    women: 'Women',
    mixed: 'Mixed',
  },
} as const

// IOC country code -> regional indicator flag
const ISO: Record<string, string> = {
  FIN: 'FI', AUT: 'AT', FRA: 'FR', SLO: 'SI', GER: 'DE', ITA: 'IT', CZE: 'CZ', EST: 'EE',
  SWE: 'SE', NOR: 'NO', SUI: 'CH', USA: 'US', CAN: 'CA', POL: 'PL', SVK: 'SK', BLR: 'BY',
}
const flag = (nat: string) =>
  ISO[nat] ? [...ISO[nat]].map((c) => String.fromCodePoint(0x1f1a5 + c.charCodeAt(0))).join('') : ''

const FR_DISCIPLINE: Record<string, string> = {
  IN: 'Individuel', SP: 'Sprint', PU: 'Poursuite', MS: 'Mass start', RL: 'Relais', SR: 'Relais mixte simple',
}

function raceName(race: Race, lang: Lang) {
  if (lang === 'en') return race.description
  const distance = race.description.match(/\d+(?:\.\d+)?x?\d*(?:\.\d+)?\s?km/i)?.[0].replace(/\s?km/i, ' km') ?? ''
  if (race.discipline === 'SR') return 'Relais mixte simple'
  if (race.discipline === 'RL' && race.category === 'MX') return `Relais mixte ${distance}`.trim()
  const gender = race.category === 'SW' ? 'Femmes' : race.category === 'SM' ? 'Hommes' : ''
  return [FR_DISCIPLINE[race.discipline] ?? race.description, distance, gender && `– ${gender}`]
    .filter(Boolean)
    .join(' ')
}

function categoryStyle(cat: string) {
  if (cat === 'SW') return 'border-pink-400/40 text-pink-300'
  if (cat === 'SM') return 'border-sky-400/40 text-sky-300'
  return 'border-amber-400/40 text-amber-300'
}

export default function CalendarView({ calendar, version }: { calendar: Calendar; version: string }) {
  const [lang, setLang] = useState<Lang>('fr')
  // Times and statuses depend on the visitor's clock and time zone: render them after mount.
  const [now, setNow] = useState<Date | null>(null)
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    const saved = localStorage.getItem('lang')
    if (saved === 'fr' || saved === 'en') setLang(saved)
    else if (!navigator.language.toLowerCase().startsWith('fr')) setLang('en')
    setOrigin(window.location.host)
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  const t = T[lang]
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  const fmt = (d: string | Date, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, opts).format(new Date(d))

  const allRaces = useMemo(
    () => calendar.events.flatMap((stage) => stage.races.map((race) => ({ race, stage }))),
    [calendar],
  )
  const featured = now
    ? allRaces.find(({ race }) => raceStatus(race, now) === 'live') ??
      allRaces.find(({ race }) => raceStatus(race, now) === 'upcoming')
    : undefined
  const lastStage = calendar.events[calendar.events.length - 1]
  const seasonOver = !!now && !!lastStage && now > new Date(lastStage.endDate) && !featured

  const switchLang = (l: Lang) => {
    setLang(l)
    localStorage.setItem('lang', l)
    document.documentElement.lang = l
  }

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-gray-100">
      <header className="border-b border-green-500/30 bg-black/40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-mono text-xl sm:text-2xl font-bold text-green-400 tracking-wider">
              BIATHLON WORLD CUP
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              {t.title} · {t.season} {calendar.seasonLabel}
            </p>
          </div>
          <div className="flex items-center gap-1 font-mono text-xs" role="group" aria-label="Language">
            {(['fr', 'en'] as const).map((l) => (
              <button
                key={l}
                onClick={() => switchLang(l)}
                aria-pressed={lang === l}
                className={`px-2.5 py-1 border ${
                  lang === l ? 'border-green-400 text-green-300 bg-green-500/10' : 'border-gray-700 text-gray-400 hover:text-gray-200'
                }`}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <section className="flex flex-wrap gap-3 items-center">
          {origin && (
            <a
              href={`webcal://${origin}${process.env.NEXT_PUBLIC_BASE_PATH}/calendar.ics`}
              title={t.subscribeHint}
              className="px-4 py-2 text-sm font-medium bg-green-500 text-black hover:bg-green-400"
            >
              {t.subscribe}
            </a>
          )}
          <a
            href={icsHref(seasonIcs(calendar))}
            download={`biathlon-${calendar.seasonLabel}.ics`}
            className="px-4 py-2 text-sm border border-green-500/50 text-green-300 hover:bg-green-500/10"
          >
            {t.downloadSeason}
          </a>
          <span className="text-xs text-gray-500">{t.subscribeHint}</span>
        </section>

        {featured && now && (
          <section className="border border-green-500/40 bg-green-500/5 p-4 sm:p-5">
            <p className="font-mono text-xs tracking-widest text-green-400 mb-2">
              {raceStatus(featured.race, now) === 'live' ? `● ${t.liveNow}` : t.nextRace}
            </p>
            <RaceRow race={featured.race} stage={featured.stage} now={now} lang={lang} fmt={fmt} withStage />
          </section>
        )}

        {seasonOver && <Newsletter title={t.seasonOver} text={t.seasonOverText} />}

        <div className="space-y-4">
          {calendar.events.map((stage) => (
            <StageCard
              key={stage.eventId}
              stage={stage}
              seasonId={calendar.seasonId}
              now={now}
              lang={lang}
              fmt={fmt}
            />
          ))}
        </div>
      </main>

      <footer className="border-t border-green-500/30 bg-black/40 mt-10">
        <div className="max-w-5xl mx-auto px-4 py-6 text-center text-gray-500 text-xs space-y-1 font-mono">
          {now && (
            <p>
              {t.timesIn} ({Intl.DateTimeFormat().resolvedOptions().timeZone})
              {calendar.updatedAt && ` · ${t.updated} ${fmt(calendar.updatedAt, { dateStyle: 'medium' })}`}
            </p>
          )}
          <p>{t.source}</p>
          <p>
            DEVELOPED BY{' '}
            <a href="https://lamouche.fr" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">
              BENOIT
            </a>
          </p>
          <p>VERSION {version}</p>
        </div>
      </footer>
    </div>
  )
}

type Fmt = (d: string | Date, opts: Intl.DateTimeFormatOptions) => string

function StageCard({
  stage,
  seasonId,
  now,
  lang,
  fmt,
}: {
  stage: Stage
  seasonId: string
  now: Date | null
  lang: Lang
  fmt: Fmt
}) {
  const t = T[lang]
  const start = stageStart(stage)
  const end = new Date(stage.endDate)
  const status = !now ? null : now < start ? 'upcoming' : now > end ? 'finished' : 'ongoing'
  const isChampionship = stage.eventId.includes('CH')

  return (
    <section
      className={`border bg-black/30 ${
        status === 'ongoing' ? 'border-green-500/60' : 'border-gray-800'
      } ${status === 'finished' ? 'opacity-60' : ''}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3 border-b border-gray-800">
        <div>
          <h2 className="text-lg font-semibold text-white">
            <span className="mr-2" aria-hidden>
              {flag(stage.nat)}
            </span>
            {stage.location}
            <span className="text-gray-500 font-normal text-sm"> · {stage.country}</span>
          </h2>
          {isChampionship && (
            <p className="text-xs text-amber-300 font-mono tracking-wide">
              {lang === 'fr' ? 'CHAMPIONNATS DU MONDE' : 'WORLD CHAMPIONSHIPS'}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-gray-300">
            {fmt(start, { day: 'numeric', month: 'short' })} – {fmt(end, { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
          {status && (
            <span
              className={`font-mono text-[11px] px-2 py-0.5 border ${
                status === 'ongoing'
                  ? 'border-green-400 text-green-300'
                  : status === 'finished'
                    ? 'border-gray-600 text-gray-400'
                    : 'border-cyan-500/50 text-cyan-300'
              }`}
            >
              {t[status].toUpperCase()}
            </span>
          )}
        </div>
      </div>

      {stage.races.length > 0 ? (
        <ul className="divide-y divide-gray-800/80">
          {stage.races.map((race) => (
            <li key={race.raceId} className="px-4 py-3">
              <RaceRow race={race} stage={stage} now={now} lang={lang} fmt={fmt} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="px-4 py-3 text-sm text-gray-400 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span>{t.noProgramme}</span>
          <a
            href={icsHref(stageIcs(stage, seasonId))}
            download={`biathlon-${stage.location}.ics`}
            className="text-green-300 hover:underline"
          >
            {t.addStage}
          </a>
          <a href={links.stage(seasonId, stage.eventId)} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">
            {t.seeOnIbu} ↗
          </a>
        </div>
      )}
    </section>
  )
}

function RaceRow({
  race,
  stage,
  now,
  lang,
  fmt,
  withStage = false,
}: {
  race: Race
  stage: Stage
  now: Date | null
  lang: Lang
  fmt: Fmt
  withStage?: boolean
}) {
  const t = T[lang]
  const status = now ? raceStatus(race, now) : null
  const gender = race.category === 'SW' ? t.women : race.category === 'SM' ? t.men : t.mixed

  return (
    <div className="flex flex-col md:flex-row md:items-center gap-3">
      <div className="md:w-40 shrink-0 font-mono text-sm">
        <div className="text-gray-400 capitalize">
          {now ? fmt(race.startTime, { weekday: 'short', day: 'numeric', month: 'short' }) : '—'}
        </div>
        <div className="text-white text-base">
          {now ? fmt(race.startTime, { hour: '2-digit', minute: '2-digit' }) : '--:--'}
          {status === 'live' && <span className="ml-2 text-xs text-red-400 animate-pulse">● LIVE</span>}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="text-white font-medium">
          {raceName(race, lang)}
          {withStage && <span className="text-gray-400 font-normal"> · {stage.location}</span>}
        </div>
        <span className={`inline-block mt-1 text-[11px] font-mono px-1.5 border ${categoryStyle(race.category)}`}>
          {gender.toUpperCase()}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <ExtLink href={links.startList(race.raceId)} label={t.startList} />
        <ExtLink href={links.live()} label={t.live} highlight={status === 'live'} />
        <ExtLink href={links.results(race.raceId)} label={t.results} muted={status === 'upcoming'} />
        <span className="hidden md:inline w-px h-5 bg-gray-700 mx-1" />
        <span className="text-xs text-gray-500 sr-only md:not-sr-only">
          {t.addToAgenda}
          {lang === 'fr' ? ' :' : ':'}
        </span>
        <a
          href={googleCalendarUrl(race, stage)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${t.addToAgenda} – ${t.google}`}
          className="px-2 py-1 border border-gray-700 text-gray-300 hover:border-green-400 hover:text-green-300"
        >
          📅 {t.google}
        </a>
        <a
          href={icsHref(raceIcs(race, stage))}
          download={`${race.raceId}.ics`}
          aria-label={`${t.addToAgenda} – ${t.ics}`}
          className="px-2 py-1 border border-gray-700 text-gray-300 hover:border-green-400 hover:text-green-300"
        >
          📅 {t.ics}
        </a>
      </div>
    </div>
  )
}

function ExtLink({ href, label, highlight, muted }: { href: string; label: string; highlight?: boolean; muted?: boolean }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`px-2 py-1 border ${
        highlight
          ? 'border-red-400 text-red-300 bg-red-500/10'
          : muted
            ? 'border-gray-800 text-gray-500 hover:text-gray-300'
            : 'border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10'
      }`}
    >
      {label}
    </a>
  )
}

function Newsletter({ title, text }: { title: string; text: string }) {
  return (
    <section className="border border-green-500/30 bg-black/40 px-6 py-8 text-center">
      <h2 className="text-2xl font-bold text-white mb-3">{title}</h2>
      <p className="text-gray-300 max-w-2xl mx-auto text-sm leading-relaxed">{text}</p>
      <div className="mt-6 flex justify-center">
        <div className="ml-embedded" data-form="K255Og"></div>
      </div>
      <Script
        id="ml-universal"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
(function(w,d,e,u,f,l,n){w[f]=w[f]||function(){(w[f].q=w[f].q||[])
.push(arguments);},l=d.createElement(e),l.async=1,l.src=u,
 n=d.getElementsByTagName(e)[0],n.parentNode.insertBefore(l,n);})
(window,document,'script','https://assets.mailerlite.com/js/universal.js','ml');
ml('account', '712166');
`,
        }}
      />
    </section>
  )
}
