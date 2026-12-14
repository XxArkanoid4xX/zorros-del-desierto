import { Temporal } from '@js-temporal/polyfill'
import SunCalc from 'suncalc'
import type { Point } from '../model/layout.ts'

export const zone = 'America/Santiago'
export const stadiumCoordinates = { latitude: -22.46028, longitude: -68.92056 }
// Approximate bearing of the pitch's north end, measured on north-up imagery.
export const pitchBearing = -11.5
export type WallClock = { date: string; minute: number; offset?: string }
export type FixtureMode = 'auto' | 'on' | 'off'
export const clockLabel = (minute: number) =>
  [Math.floor(minute / 60), minute % 60].map((v) => String(v).padStart(2, '0')).join(':')
const rad = Math.PI / 180
const localTime = new Intl.DateTimeFormat('es-CL', {
  timeZone: zone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function inStadiumTime(epoch = Date.now()): WallClock {
  const time = Temporal.Instant.fromEpochMilliseconds(epoch).toZonedDateTimeISO(zone)
  return {
    date: time.toPlainDate().toString(),
    minute: time.hour * 60 + time.minute,
    offset: time.offset,
  }
}

export function stadiumInstant(wall: WallClock, timeZone = zone) {
  const local = wall.date + 'T' + clockLabel(wall.minute)
  if (wall.offset && timeZone === zone) {
    return Temporal.ZonedDateTime.from(local + wall.offset + '[' + timeZone + ']', {
      offset: 'prefer',
      disambiguation: 'compatible',
    })
  }
  return Temporal.PlainDateTime.from(local).toZonedDateTime(timeZone, { disambiguation: 'compatible' })
}

export function shiftTime(wall: WallClock, minutes: number): WallClock {
  return inStadiumTime(stadiumInstant(wall).add({ minutes }).epochMilliseconds)
}

const smooth = (low: number, high: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)))
  return t * t * (3 - 2 * t)
}

let cachedDay = ''
let sunrise = '',
  sunset = ''
export function calculateSun(wall: WallClock) {
  const instant = stadiumInstant(wall)
  const { latitude, longitude } = stadiumCoordinates
  const position = SunCalc.getPosition(new Date(instant.epochMilliseconds), latitude, longitude)
  const altitude = position.altitude / rad
  // SunCalc measures from south toward west. Convert to clockwise from north.
  const azimuth = (position.azimuth / rad + 540) % 360
  const modelAzimuth = (azimuth - pitchBearing) * rad
  const horizontal = Math.cos(position.altitude)
  const direction: Point = [
    Math.sin(modelAzimuth) * horizontal,
    Math.sin(position.altitude),
    -Math.cos(modelAzimuth) * horizontal,
  ]
  if (cachedDay !== wall.date) {
    const noon = stadiumInstant({ date: wall.date, minute: 720 })
    const times = SunCalc.getTimes(new Date(noon.epochMilliseconds), latitude, longitude)
    sunrise = localTime.format(times.sunrise)
    sunset = localTime.format(times.sunset)
    cachedDay = wall.date
  }
  const direct = altitude > 0 ? Math.pow(Math.max(0, direction[1]), 0.53) * smooth(0, 3, altitude) : 0
  return {
    altitude,
    azimuth,
    direction,
    direct,
    daylight: smooth(-9, 9, altitude),
    sunrise,
    sunset,
    offset: instant.offset,
    actualTime: clockLabel(instant.hour * 60 + instant.minute),
  }
}

export type SunReading = ReturnType<typeof calculateSun>
export function fixtureLevel(mode: FixtureMode, altitude: number, threshold: number, intensity: number) {
  if (mode === 'off') return 0
  return (
    Math.max(0, Math.min(1, intensity)) *
    (mode === 'on' ? 1 : 1 - smooth(threshold - 5, threshold, altitude))
  )
}
