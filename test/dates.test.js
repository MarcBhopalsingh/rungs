import { test } from 'node:test'
import assert from 'node:assert/strict'
import { localDate, puzzleNumber } from '../public/dates.js'

test('uses the local calendar date', () => {
  assert.equal(localDate(new Date(2027, 0, 2, 23, 59)), '2027-01-02')
  assert.equal(localDate(new Date(2027, 0, 3, 0, 1)), '2027-01-03')
})

test('numbers puzzles from launch day as #1', () => {
  assert.equal(puzzleNumber('2027-01-01'), 1)
  assert.equal(puzzleNumber('2027-03-01'), 60)
})
