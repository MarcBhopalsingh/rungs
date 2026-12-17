import { EMPTY_STATS } from './stats.js'
import { addDays } from './dates.js'

const GAME_PREFIX = 'rungs:game:'
const STATS_KEY = 'rungs:stats'
const SEEN_HELP_KEY = 'rungs:seenHelp'
const KEPT_DAYS = 7

export function loadGame(date) {
  return JSON.parse(localStorage.getItem(GAME_PREFIX + date))
}

export function saveGame(date, state) {
  localStorage.setItem(GAME_PREFIX + date, JSON.stringify(state))
}

export function loadStats() {
  return JSON.parse(localStorage.getItem(STATS_KEY)) ?? EMPTY_STATS
}

export function saveStats(stats) {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats))
}

export function pruneGames(today) {
  const oldest = addDays(today, 1 - KEPT_DAYS)
  Object.keys(localStorage)
    .filter(key => key.startsWith(GAME_PREFIX) && key.slice(GAME_PREFIX.length) < oldest)
    .forEach(key => localStorage.removeItem(key))
}

export function hasSeenHelp() {
  return localStorage.getItem(SEEN_HELP_KEY) !== null
}

export function markHelpSeen() {
  localStorage.setItem(SEEN_HELP_KEY, 'true')
}
