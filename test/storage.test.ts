import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { newGame, type, submit, reveal, outcome } from '../src/game.ts'
import { loadGame, saveGame, loadStats, saveStats, pruneGames } from '../src/storage.ts'
import { EMPTY_STATS, recordWin } from '../src/stats.ts'

function fakeLocalStorage() {
  const store: Record<string, string> = {}
  return Object.defineProperties(store, {
    getItem: { value: (key: string) => (key in store ? store[key] : null) },
    setItem: { value: (key: string, value: unknown) => (store[key] = String(value)) },
    removeItem: { value: (key: string) => delete store[key] },
  }) as unknown as Storage
}

beforeEach(() => {
  globalThis.localStorage = fakeLocalStorage()
})

const puzzle = { words: ['SUN', 'FLOWER', 'POT', 'HOLE', 'PUNCH', 'LINE', 'DANCE'], accept: { 3: ['HELD'] } }

test('restores a game in progress exactly and it plays on the same', () => {
  const midGame = ['L', 'O'].reduce(type, submit([...'AAAAA'].reduce(type, newGame(puzzle))).state)
  saveGame('2027-01-01', midGame)
  const restored = loadGame('2027-01-01')
  assert.deepEqual(restored, midGame)
  assert.deepEqual(reveal(restored), reveal(midGame))
})

test('has no game for a day not played', () => {
  assert.equal(loadGame('2027-01-01'), null)
})

test('restores a finished game as finished', () => {
  const lost = reveal(reveal(reveal(reveal(reveal(newGame(puzzle))))))
  saveGame('2027-01-01', lost)
  assert.equal(outcome(loadGame('2027-01-01')!), 'lost')
})

test('stats start empty and persist', () => {
  assert.deepEqual(loadStats(), EMPTY_STATS)
  const stats = recordWin(EMPTY_STATS, '2027-01-01', 0)
  saveStats(stats)
  assert.deepEqual(loadStats(), stats)
})

test('keeps only the last seven days of games', () => {
  const dates = ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-08', '2027-01-09']
  dates.forEach(date => saveGame(date, newGame(puzzle)))
  saveStats(EMPTY_STATS)
  pruneGames('2027-01-09')
  assert.deepEqual(Object.keys(localStorage).sort(), [
    'rungs:game:2027-01-03', 'rungs:game:2027-01-08', 'rungs:game:2027-01-09', 'rungs:stats',
  ])
})
