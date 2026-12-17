import { LAUNCH_DATE } from './config.ts'

const DAY_MS = 86_400_000
const MINUTE_MS = 60_000

export function localDate(now: Date) {
  return new Date(now.getTime() - now.getTimezoneOffset() * MINUTE_MS).toISOString().slice(0, 10)
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10)
}

export function daysBetween(from: string, to: string) {
  return (Date.parse(to) - Date.parse(from)) / DAY_MS
}

export function puzzleNumber(date: string) {
  return daysBetween(LAUNCH_DATE, date) + 1
}

export function msUntilNextPuzzle(date: string, now: Date) {
  return new Date(`${addDays(date, 1)}T00:00`).getTime() - now.getTime()
}

export function formatCountdown(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}
