import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EMPTY_STATS, recordWin, recordLoss, streakOn, winPercent } from '../public/stats.js'

test('a first win counts the game, the mistakes and starts a streak', () => {
  const stats = recordWin(EMPTY_STATS, '2027-01-01', 2)
  assert.deepEqual(stats, {
    played: 1,
    wins: 1,
    currentStreak: 1,
    maxStreak: 1,
    lastWonDate: '2027-01-01',
    distribution: { 0: 0, 1: 0, 2: 1, 3: 0, 4: 0, lost: 0 },
  })
})

test('a win the day after a win extends the streak', () => {
  const stats = recordWin(recordWin(EMPTY_STATS, '2027-01-01', 0), '2027-01-02', 0)
  assert.equal(stats.currentStreak, 2)
  assert.equal(stats.maxStreak, 2)
  assert.equal(stats.distribution[0], 2)
})

test('a win after a missed day restarts the streak at one and keeps the max', () => {
  const twoDays = recordWin(recordWin(EMPTY_STATS, '2027-01-01', 0), '2027-01-02', 0)
  const stats = recordWin(twoDays, '2027-01-04', 1)
  assert.equal(stats.currentStreak, 1)
  assert.equal(stats.maxStreak, 2)
})

test('a loss resets the streak and counts as lost', () => {
  const stats = recordLoss(recordWin(EMPTY_STATS, '2027-01-01', 0))
  assert.equal(stats.played, 2)
  assert.equal(stats.wins, 1)
  assert.equal(stats.currentStreak, 0)
  assert.equal(stats.maxStreak, 1)
  assert.equal(stats.distribution.lost, 1)
  assert.equal(recordWin(stats, '2027-01-02', 0).currentStreak, 1)
})

test('the streak shows as zero once a day has been missed', () => {
  const stats = recordWin(EMPTY_STATS, '2027-01-01', 0)
  assert.equal(streakOn(stats, '2027-01-01'), 1)
  assert.equal(streakOn(stats, '2027-01-02'), 1)
  assert.equal(streakOn(stats, '2027-01-03'), 0)
  assert.equal(streakOn(EMPTY_STATS, '2027-01-01'), 0)
})

test('win percent rounds and is zero before any game', () => {
  assert.equal(winPercent(EMPTY_STATS), 0)
  assert.equal(winPercent({ played: 3, wins: 2 }), 67)
})
