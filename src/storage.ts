import { EMPTY_STATS, type Stats } from './stats.ts'
import type { GameState } from './game.ts'
import { addDays } from './dates.ts'

const GAME_PREFIX = 'rungs:game:'
const STATS_KEY = 'rungs:stats'
const SEEN_HELP_KEY = 'rungs:seenHelp'
const KEPT_DAYS = 7

function read<T>(key: string): T | null {
  const json = localStorage.getItem(key)
  return json === null ? null : JSON.parse(json)
}

export function loadGame(date: string) {
  return read<GameState>(GAME_PREFIX + date)
}

export function saveGame(date: string, state: GameState) {
  localStorage.setItem(GAME_PREFIX + date, JSON.stringify(state))
}

export function loadStats() {
  return read<Stats>(STATS_KEY) ?? EMPTY_STATS
}

export function saveStats(stats: Stats) {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats))
}

export function pruneGames(today: string) {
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
