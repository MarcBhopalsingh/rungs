import { EMPTY_STATS } from './stats.js'
import { addDays } from './dates.js'

const GAME_PREFIX = 'rungs:game:'
const STATS_KEY = 'rungs:stats'
const KEPT_DAYS = 7

function read(key) {
  return JSON.parse(localStorage.getItem(key))
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function loadGame(date) {
  return read(GAME_PREFIX + date)
}

export function saveGame(date, state) {
  write(GAME_PREFIX + date, state)
}

export function loadStats() {
  return read(STATS_KEY) ?? EMPTY_STATS
}

export function saveStats(stats) {
  write(STATS_KEY, stats)
}

export function pruneGames(today) {
  const oldest = addDays(today, 1 - KEPT_DAYS)
  Object.keys(localStorage)
    .filter(key => key.startsWith(GAME_PREFIX) && key.slice(GAME_PREFIX.length) < oldest)
    .forEach(key => localStorage.removeItem(key))
}
