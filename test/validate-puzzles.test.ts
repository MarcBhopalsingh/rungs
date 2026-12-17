import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { puzzleErrors, missingDates, reuseWarnings } from '../scripts/validate-puzzles.ts'
import type { Puzzle } from '../src/game.ts'

const valid = {
  date: '2027-01-01',
  words: ['SUN', 'FLOWER', 'POT', 'HOLE', 'PUNCH', 'LINE', 'DANCE'],
  links: ['sunflower', 'flowerpot', 'pothole', 'hole punch', 'punchline', 'line dance'],
  accept: { 3: ['HELD'] },
}

function errorsWith(changes: Partial<Puzzle>, filename = '2027-01/2027-01-01.json') {
  return puzzleErrors(filename, { ...valid, ...changes })
}

function withWord(index: number, word: string) {
  return valid.words.map((current, i) => (i === index ? word : current))
}

test('passes the example puzzles', async () => {
  const dir = new URL('../public/puzzles/', import.meta.url)
  for (const filename of (await readdir(dir, { recursive: true })).filter(name => name.endsWith('.json'))) {
    const puzzle = JSON.parse(await readFile(new URL(filename, dir), 'utf8'))
    assert.deepEqual(puzzleErrors(filename, puzzle), [])
  }
})

test('fails a link that does not match its words', () => {
  const links = valid.links.with(2, 'potholes')
  assert.deepEqual(errorsWith({ links }), ['link "potholes" does not match POT + HOLE'])
})

test('fails lowercase and non-letter words', () => {
  assert.match(errorsWith({ words: withWord(2, 'pot') }).join(), /"pot" must be uppercase/)
  assert.match(errorsWith({ words: withWord(2, 'P-T') }).join(), /"P-T" must be uppercase/)
})

test('fails words outside the length limits', () => {
  assert.match(errorsWith({ words: withWord(0, 'S') }).join(), /"S" must be 2 to 8 letters/)
  assert.match(errorsWith({ words: withWord(2, 'PO') }).join(), /"PO" must be 3 to 7 letters/)
  assert.match(errorsWith({ words: withWord(2, 'POTTERYS') }).join(), /"POTTERYS" must be 3 to 7 letters/)
})

test('fails a repeated word', () => {
  assert.match(errorsWith({ words: withWord(5, 'POT') }).join(), /words must not repeat/)
})

test('fails a path that does not match the date', () => {
  assert.deepEqual(errorsWith({}, '2027-01/2027-01-02.json'), ['date "2027-01-01" does not match the path'])
  assert.deepEqual(errorsWith({}, '2027-01-01.json'), ['date "2027-01-01" does not match the path'])
  assert.deepEqual(errorsWith({}, '2026-12/2027-01-01.json'), ['date "2027-01-01" does not match the path'])
})

test('fails accept alternates with the wrong length or first letter', () => {
  assert.equal(errorsWith({ accept: { 3: ['HOLES'] } }).length, 1)
  assert.equal(errorsWith({ accept: { 3: ['MOLE'] } }).length, 1)
  assert.equal(errorsWith({ accept: { 0: ['SON'] } }).length, 1)
})

test('lists every date missing from the range', () => {
  assert.deepEqual(missingDates(['2027-01-01', '2027-01-03'], '2027-01-01', '2027-01-04'), ['2027-01-02', '2027-01-04'])
  assert.deepEqual(missingDates([], '2027-01-01', '2026-12-31'), [])
})

test('warns when a hidden word comes back within 30 days', () => {
  const puzzle = (date: string, hidden: string[]) => ({ date, words: ['TOP', ...hidden, 'END'] })
  const january = puzzle('2027-01-01', ['POT', 'B', 'C', 'D', 'E'])
  assert.deepEqual(reuseWarnings([puzzle('2027-01-31', ['POT', 'F', 'G', 'H', 'I']), january]), ['POT is hidden on 2027-01-31 and 2027-01-01'])
  assert.deepEqual(reuseWarnings([january, puzzle('2027-02-01', ['POT', 'F', 'G', 'H', 'I'])]), [])
})
