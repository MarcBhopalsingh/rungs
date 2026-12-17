import { LAUNCH_DATE } from './config.js'

const DAY_MS = 86_400_000
const MINUTE_MS = 60_000

export function localDate(now) {
  return new Date(now.getTime() - now.getTimezoneOffset() * MINUTE_MS).toISOString().slice(0, 10)
}

export function addDays(date, days) {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10)
}

export function daysBetween(from, to) {
  return (Date.parse(to) - Date.parse(from)) / DAY_MS
}

export function puzzleNumber(date) {
  return daysBetween(LAUNCH_DATE, date) + 1
}

export function msUntilNextPuzzle(date, now) {
  return new Date(`${addDays(date, 1)}T00:00`) - now
}

export function formatCountdown(ms) {
  const seconds = Math.ceil(ms / 1000)
  const pad = n => String(n).padStart(2, '0')
  return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}
