import { addDays } from './dates.ts'

export type Bucket = number | 'lost'

export type Stats = {
  played: number
  wins: number
  currentStreak: number
  maxStreak: number
  lastWonDate: string | null
  distribution: Record<Bucket, number>
}

export const EMPTY_STATS: Stats = {
  played: 0,
  wins: 0,
  currentStreak: 0,
  maxStreak: 0,
  lastWonDate: null,
  distribution: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, lost: 0 },
}

function count(stats: Stats, bucket: Bucket) {
  return { ...stats.distribution, [bucket]: stats.distribution[bucket] + 1 }
}

export function recordWin(stats: Stats, date: string, mistakes: number): Stats {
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

export function recordLoss(stats: Stats): Stats {
  return { ...stats, played: stats.played + 1, currentStreak: 0, distribution: count(stats, 'lost') }
}

export function streakOn(stats: Stats, date: string) {
  return stats.lastWonDate !== null && stats.lastWonDate >= addDays(date, -1) ? stats.currentStreak : 0
}

export function winPercent(stats: Pick<Stats, 'played' | 'wins'>) {
  return stats.played ? Math.round((stats.wins / stats.played) * 100) : 0
}
