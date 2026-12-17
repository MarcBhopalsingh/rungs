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
