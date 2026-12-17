import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LAUNCH_DATE } from '../public/config.js'
import { addDays, localDate, puzzleNumber, msUntilNextPuzzle, formatCountdown } from '../public/dates.js'

test('uses the local calendar date', () => {
  assert.equal(localDate(new Date(2027, 0, 2, 23, 59)), '2027-01-02')
  assert.equal(localDate(new Date(2027, 0, 3, 0, 1)), '2027-01-03')
})

test('numbers puzzles from launch day as #1', () => {
  assert.equal(puzzleNumber(LAUNCH_DATE), 1)
  assert.equal(puzzleNumber(addDays(LAUNCH_DATE, 59)), 60)
})

test('counts down to local midnight after the puzzle date', () => {
  assert.equal(msUntilNextPuzzle('2027-01-01', new Date(2027, 0, 1, 23, 59, 30)), 30_000)
  assert.ok(msUntilNextPuzzle('2027-01-01', new Date(2027, 0, 2, 0, 0, 1)) < 0)
})

test('formats the countdown as H:MM:SS rounding up to the second', () => {
  assert.equal(formatCountdown(((4 * 60 + 12) * 60 + 9) * 1000), '4:12:09')
  assert.equal(formatCountdown(500), '0:00:01')
  assert.equal(formatCountdown(0), '0:00:00')
})
