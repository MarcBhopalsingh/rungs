import { addDays } from './dates.js'

export const EMPTY_STATS = {
  played: 0,
  wins: 0,
  currentStreak: 0,
  maxStreak: 0,
  lastWonDate: null,
  distribution: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, lost: 0 },
}

function count(stats, bucket) {
  return { ...stats.distribution, [bucket]: stats.distribution[bucket] + 1 }
}

export function recordWin(stats, date, mistakes) {
  const currentStreak = stats.lastWonDate === addDays(date, -1) ? stats.currentStreak + 1 : 1
  return {
    played: stats.played + 1,
    wins: stats.wins + 1,
    currentStreak,
    maxStreak: Math.max(stats.maxStreak, currentStreak),
    lastWonDate: date,
    distribution: count(stats, mistakes),
  }
}

export function recordLoss(stats) {
  return { ...stats, played: stats.played + 1, currentStreak: 0, distribution: count(stats, 'lost') }
}

export function streakOn(stats, date) {
  return stats.lastWonDate >= addDays(date, -1) ? stats.currentStreak : 0
}

export function winPercent(stats) {
  return stats.played ? Math.round((stats.wins / stats.played) * 100) : 0
}
